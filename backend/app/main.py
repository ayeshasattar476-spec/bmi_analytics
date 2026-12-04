"""FastAPI application entrypoint and REST API routes for Lifestyle & BMI Analytics."""

import os
import sys
from contextlib import asynccontextmanager
from pathlib import Path

os.environ.setdefault("FASTAPI_DISABLE_TELEMETRY", "1")
os.environ.setdefault("OTEL_SDK_DISABLED", "true")

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fastapi import Depends, FastAPI, File, HTTPException, Query, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.models import DatasetImport
from app.schemas import (
    BmiCalculateRequest,
    BmiCalculateResponse,
    DashboardAnalyticsResponse,
    DatasetStatusResponse,
    LifestyleAnalysisRequest,
    LifestyleAnalysisResponse,
    ProfileThresholds,
    ResearchInsightsResponse,
    ThresholdTestRequest,
    ThresholdTestResponse,
)
from app.services.analytics import (
    compute_dashboard_analytics,
    compute_research_insights,
    get_active_dataset,
    get_dataset_status,
    run_threshold_test,
)
from app.services.bmi import calculate_bmi_result
from app.services.csv_loader import CsvValidationError, import_csv_bytes, import_csv_from_path
from app.services.profiler import analyze_lifestyle_submission, default_thresholds


def _initialize_database_and_dataset() -> None:
    """Ensure tables exist and default UCI dataset is loaded (safe for serverless cold starts)."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        active = get_active_dataset(db)
        csv_path = Path(settings.default_dataset_path)
        if active is None and csv_path.exists():
            import_csv_from_path(db, csv_path, source_type="official_uci")
    except Exception as exc:
        print(f"[startup warning] Failed to auto-load default UCI dataset: {exc}")
    finally:
        db.close()


def get_initialized_db():
    """Yield a DB session after ensuring serverless /tmp SQLite is initialized."""
    _initialize_database_and_dataset()
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize database schema and load the official UCI CSV dataset if present."""
    _initialize_database_and_dataset()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "REST API for Analyzing Lifestyle Patterns Within Different Obesity Categories "
        "(UCI Obesity Dataset)."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check(db: Session = Depends(get_initialized_db)):
    """Health check endpoint verifying API and active dataset readiness."""
    dataset = get_active_dataset(db)
    return {
        "status": "ok",
        "service": settings.app_name,
        "dataset_loaded": dataset is not None,
        "record_count": dataset.row_count if dataset else 0,
    }


@app.post("/api/bmi/calculate", response_model=BmiCalculateResponse)
def calculate_bmi(payload: BmiCalculateRequest):
    """Calculate BMI = Weight (kg) / Height (m)^2 with standard adult screening and under-20 notice."""
    return calculate_bmi_result(
        height_cm=payload.height_cm,
        weight_kg=payload.weight_kg,
        age=payload.age,
        gender=payload.gender,
    )


@app.get("/api/lifestyle/thresholds", response_model=ProfileThresholds)
def get_default_thresholds():
    """Return the configurable default thresholds used for descriptive profile classification."""
    return default_thresholds()


@app.post("/api/lifestyle/analyze", response_model=LifestyleAnalysisResponse)
def analyze_lifestyle(payload: LifestyleAnalysisRequest):
    """Evaluate 7 lifestyle inputs and return descriptive observations and profile classification."""
    return analyze_lifestyle_submission(payload)


@app.get("/api/dataset/status", response_model=DatasetStatusResponse)
def dataset_status(db: Session = Depends(get_initialized_db)):
    """Return active dataset metadata and identified CSV columns & data types."""
    return get_dataset_status(db)


@app.post("/api/dataset/upload", response_model=DatasetStatusResponse)
async def upload_dataset(
    file: UploadFile = File(...),
    db: Session = Depends(get_initialized_db),
):
    """Upload and validate a CSV file following the UCI Obesity Dataset schema."""
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please upload a valid .csv file.",
        )

    raw_bytes = await file.read()
    if len(raw_bytes) > 25 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="CSV file exceeds maximum allowed size of 25 MB.",
        )

    try:
        import_csv_bytes(
            db=db,
            raw_bytes=raw_bytes,
            filename=file.filename,
            source_type="uploaded_csv",
        )
    except CsvValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Unexpected error while processing CSV: {exc}",
        ) from exc

    return get_dataset_status(db)


@app.post("/api/dataset/load-official", response_model=DatasetStatusResponse)
def load_official_dataset(db: Session = Depends(get_initialized_db)):
    """Load or reload the official UCI ObesityDataSet_raw_and_data_sinthetic.csv file."""
    csv_path = Path(settings.default_dataset_path)
    try:
        import_csv_from_path(db=db, csv_path=csv_path, source_type="official_uci")
    except CsvValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    return get_dataset_status(db)


@app.delete("/api/dataset/clear", response_model=DatasetStatusResponse)
def clear_active_dataset(db: Session = Depends(get_initialized_db)):
    """Deactivate current dataset records (useful for inspecting the empty state)."""
    db.query(DatasetImport).update({DatasetImport.is_active: False})
    db.commit()
    return get_dataset_status(db)


@app.get("/api/analytics/dashboard", response_model=DashboardAnalyticsResponse)
def dashboard_analytics(
    category: str = Query("All", description="Filter by obesity category or 'All'"),
    db: Session = Depends(get_initialized_db),
):
    """Compute real-time category and lifestyle analytics from the loaded dataset."""
    return compute_dashboard_analytics(db=db, selected_category=category)


@app.post("/api/analytics/threshold-test", response_model=ThresholdTestResponse)
def threshold_test(payload: ThresholdTestRequest, db: Session = Depends(get_initialized_db)):
    """Reclassify dataset records with custom thresholds for Experiment 5 (Threshold Testing)."""
    return run_threshold_test(
        db=db,
        custom_thresholds=payload.thresholds,
        selected_category=payload.category or "All",
    )


@app.get("/api/analytics/research-insights", response_model=ResearchInsightsResponse)
def research_insights(db: Session = Depends(get_initialized_db)):
    """Return empirical metrics for the 5 project research experiments."""
    return compute_research_insights(db=db)
