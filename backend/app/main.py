"""FastAPI application (class-based) exposing the REST API for Lifestyle & BMI Analytics."""

import os
import sys
import threading
from pathlib import Path
from typing import Iterator

os.environ.setdefault("FASTAPI_DISABLE_TELEMETRY", "1")
os.environ.setdefault("OTEL_SDK_DISABLED", "true")

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fastapi import Depends, FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.config import settings
from app.database import db_manager, get_db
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
from app.services.analytics import AnalyticsEngine, DatasetRepository
from app.services.bmi import BMICalculator
from app.services.csv_loader import CsvDatasetLoader, CsvValidationError
from app.services.profiler import LifestyleProfiler
from app.services.upload_validator import UploadValidator


class DatasetBootstrapper:
    """Makes sure tables exist and the official UCI dataset is loaded.

    Serverless platforms (Vercel) may skip startup events and start a fresh
    container with an empty database, so this runs safely on every request:
    it only does real work when nothing has been imported yet.
    """

    def __init__(self, csv_path: Path) -> None:
        self._csv_path = csv_path
        self._lock = threading.Lock()
        self._tables_ready = False

    def ensure_ready(self, db: Session) -> None:
        with self._lock:
            if not self._tables_ready:
                db_manager.create_tables()
                self._tables_ready = True
            try:
                if not DatasetRepository(db).has_any_dataset() and self._csv_path.exists():
                    CsvDatasetLoader(db).import_path(self._csv_path, source_type="official_uci")
            except Exception as exc:  # never crash a request because of the auto-load
                db.rollback()
                print(f"[startup warning] Failed to auto-load default UCI dataset: {exc}")


bootstrapper = DatasetBootstrapper(Path(settings.default_dataset_path))


def get_ready_db(db: Session = Depends(get_db)) -> Iterator[Session]:
    """DB session that is guaranteed to have tables and the default dataset loaded."""
    bootstrapper.ensure_ready(db)
    yield db


class LifestyleAnalyticsApp:
    """Builds the FastAPI application and registers every route as a method."""

    def __init__(self) -> None:
        self._bmi = BMICalculator()
        self._profiler = LifestyleProfiler()
        self._upload_validator = UploadValidator(settings.max_upload_mb)
        self.app = FastAPI(
            title=settings.app_name,
            version=settings.app_version,
            description=(
                "REST API for Analyzing Lifestyle Patterns Within Different Obesity Categories "
                "(UCI Obesity Dataset)."
            ),
        )
        self._configure_cors()
        self._register_routes()

    # ---- setup -------------------------------------------------------------
    def _configure_cors(self) -> None:
        self.app.add_middleware(
            CORSMiddleware,
            allow_origins=settings.cors_origins,
            allow_credentials=False,
            allow_methods=["*"],
            allow_headers=["*"],
        )

    def _register_routes(self) -> None:
        add = self.app.add_api_route
        add("/api/health", self.health_check, methods=["GET"])
        add("/api/bmi/calculate", self.calculate_bmi, methods=["POST"], response_model=BmiCalculateResponse)
        add("/api/lifestyle/thresholds", self.default_thresholds, methods=["GET"], response_model=ProfileThresholds)
        add("/api/lifestyle/analyze", self.analyze_lifestyle, methods=["POST"], response_model=LifestyleAnalysisResponse)
        add("/api/dataset/status", self.dataset_status, methods=["GET"], response_model=DatasetStatusResponse)
        add("/api/dataset/upload", self.upload_dataset, methods=["POST"], response_model=DatasetStatusResponse)
        add("/api/dataset/load-official", self.load_official_dataset, methods=["POST"], response_model=DatasetStatusResponse)
        add("/api/dataset/clear", self.clear_dataset, methods=["DELETE"], response_model=DatasetStatusResponse)
        add("/api/analytics/dashboard", self.dashboard_analytics, methods=["GET"], response_model=DashboardAnalyticsResponse)
        add("/api/analytics/threshold-test", self.threshold_test, methods=["POST"], response_model=ThresholdTestResponse)
        add("/api/analytics/research-insights", self.research_insights, methods=["GET"], response_model=ResearchInsightsResponse)

    # ---- route handlers ----------------------------------------------------
    def health_check(self, db: Session = Depends(get_ready_db)):
        """Health check verifying API and active dataset readiness."""
        dataset = DatasetRepository(db).get_active_dataset()
        return {
            "status": "ok",
            "service": settings.app_name,
            "dataset_loaded": dataset is not None,
            "record_count": dataset.row_count if dataset else 0,
        }

    def calculate_bmi(self, payload: BmiCalculateRequest):
        """BMI = Weight (kg) / Height (m)^2 with adult screening and under-20 notice."""
        return self._bmi.calculate(
            height_cm=payload.height_cm,
            weight_kg=payload.weight_kg,
            age=payload.age,
            gender=payload.gender,
        )

    def default_thresholds(self):
        """Default configurable thresholds for descriptive profile classification."""
        return LifestyleProfiler.default_thresholds()

    def analyze_lifestyle(self, payload: LifestyleAnalysisRequest):
        """Evaluate 7 lifestyle inputs and return observations and a profile."""
        return self._profiler.analyze(payload)

    def dataset_status(self, db: Session = Depends(get_ready_db)):
        """Active dataset metadata and detected CSV columns & data types."""
        return DatasetRepository(db).status()

    async def upload_dataset(self, file: UploadFile = File(...), db: Session = Depends(get_ready_db)):
        """Upload and validate a CSV file following the UCI Obesity Dataset schema."""
        self._upload_validator.validate_filename(file.filename)
        raw_bytes = await file.read()
        self._upload_validator.validate_size(raw_bytes)

        try:
            CsvDatasetLoader(db).import_bytes(raw_bytes, file.filename, source_type="uploaded_csv")
        except CsvValidationError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        except Exception as exc:
            raise HTTPException(
                status_code=500, detail=f"Unexpected error while processing CSV: {exc}"
            ) from exc

        return DatasetRepository(db).status()

    def load_official_dataset(self, db: Session = Depends(get_ready_db)):
        """Load or reload the official UCI ObesityDataSet_raw_and_data_sinthetic.csv file."""
        try:
            CsvDatasetLoader(db).import_path(Path(settings.default_dataset_path), source_type="official_uci")
        except CsvValidationError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        return DatasetRepository(db).status()

    def clear_dataset(self, db: Session = Depends(get_ready_db)):
        """Deactivate the current dataset (to inspect the empty state)."""
        repository = DatasetRepository(db)
        repository.deactivate_all()
        return repository.status()

    def dashboard_analytics(
        self,
        category: str = Query("All", description="Filter by obesity category or 'All'"),
        db: Session = Depends(get_ready_db),
    ):
        """Real-time category and lifestyle analytics from the loaded dataset."""
        return AnalyticsEngine(db).dashboard(selected_category=category)

    def threshold_test(self, payload: ThresholdTestRequest, db: Session = Depends(get_ready_db)):
        """Reclassify dataset records with custom thresholds (Experiment 5)."""
        return AnalyticsEngine(db).threshold_test(
            custom_thresholds=payload.thresholds,
            selected_category=payload.category or "All",
        )

    def research_insights(self, db: Session = Depends(get_ready_db)):
        """Empirical metrics for the 5 research experiments."""
        return AnalyticsEngine(db).research_insights()


# Module-level ASGI app: `uvicorn app.main:app` locally, imported by api/index.py on Vercel.
app = LifestyleAnalyticsApp().app
