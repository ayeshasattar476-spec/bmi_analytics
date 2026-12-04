"""Backend integration and unit tests covering BMI, CSV loading, profiling, and analytics."""

from pathlib import Path
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.config import settings
from app.database import Base, get_db
from app.main import app


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / "test_lifestyle.db"
    test_engine = create_engine(
        f"sqlite:///{db_file.as_posix()}",
        connect_args={"check_same_thread": False},
        future=True,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine, future=True)
    Base.metadata.create_all(bind=test_engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def test_bmi_adult_categories(client):
    cases = [
        (170, 50, 25, "Underweight"),
        (175, 70, 28, "Normal weight"),
        (175, 85, 30, "Overweight"),
        (175, 98, 35, "Obesity Class I"),
        (170, 108, 40, "Obesity Class II"),
        (165, 118, 45, "Obesity Class III"),
    ]
    for height_cm, weight_kg, age, expected_cat in cases:
        resp = client.post(
            "/api/bmi/calculate",
            json={"height_cm": height_cm, "weight_kg": weight_kg, "age": age},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["category"] == expected_cat
        assert data["is_pediatric_or_adolescent"] is False
        assert data["age_notice"] is None


def test_bmi_under_20_percentile_notice(client):
    resp = client.post(
        "/api/bmi/calculate",
        json={"height_cm": 165, "weight_kg": 60, "age": 17, "gender": "Female"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["is_pediatric_or_adolescent"] is True
    assert "percentile" in data["age_notice"].lower()
    assert "Pediatric / Adolescent" in data["category"]


def test_lifestyle_profiles_and_validation(client):
    # Higher-activity profile
    r1 = client.post(
        "/api/lifestyle/analyze",
        json={
            "faf": 2.5,
            "favc": "no",
            "fcvc": 3.0,
            "tue": 0.5,
            "caec": "Sometimes",
            "ch2o": 2.5,
            "ncp": 3.0,
        },
    )
    assert r1.status_code == 200
    assert r1.json()["profile"] == "Higher-activity profile"

    # Lower-activity profile
    r2 = client.post(
        "/api/lifestyle/analyze",
        json={
            "faf": 0.0,
            "favc": "yes",
            "fcvc": 1.5,
            "tue": 1.5,
            "caec": "Frequently",
            "ch2o": 1.5,
            "ncp": 3.0,
        },
    )
    assert r2.status_code == 200
    assert r2.json()["profile"] == "Lower-activity profile"

    # Mixed profile
    r3 = client.post(
        "/api/lifestyle/analyze",
        json={
            "faf": 1.2,
            "favc": "yes",
            "fcvc": 2.0,
            "tue": 1.0,
            "caec": "Sometimes",
            "ch2o": 2.0,
            "ncp": 3.0,
        },
    )
    assert r3.status_code == 200
    assert r3.json()["profile"] == "Mixed profile"


def test_csv_upload_error_handling(client):
    # Missing columns error
    bad_csv = b"Gender,Age,Height,Weight\nFemale,22,1.65,60\n"
    resp = client.post(
        "/api/dataset/upload",
        files={"file": ("bad.csv", bad_csv, "text/csv")},
    )
    assert resp.status_code == 422
    assert "missing required" in resp.json()["detail"].lower()

    # Non-CSV extension
    resp2 = client.post(
        "/api/dataset/upload",
        files={"file": ("bad.txt", b"hello", "text/plain")},
    )
    assert resp2.status_code == 400


def test_official_uci_dataset_integration(client):
    csv_path = Path(settings.default_dataset_path)
    assert csv_path.exists(), f"Expected UCI CSV at {csv_path}"

    load_resp = client.post("/api/dataset/load-official")
    assert load_resp.status_code == 200
    status_data = load_resp.json()
    assert status_data["loaded"] is True
    assert status_data["row_count"] == 2111
    assert len(status_data["columns"]) == 17

    dash_resp = client.get("/api/analytics/dashboard?category=All")
    assert dash_resp.status_code == 200
    dash = dash_resp.json()
    assert dash["dataset_loaded"] is True
    assert dash["total_records"] == 2111
    assert dash["filtered_records"] == 2111
    assert len(dash["category_distribution"]) == 7
    assert sum(c["count"] for c in dash["category_distribution"]) == 2111
    assert sum(p["count"] for p in dash["profile_distribution"]) == 2111

    # Filtered query
    filtered_resp = client.get("/api/analytics/dashboard?category=Obesity_Type_I")
    assert filtered_resp.status_code == 200
    filtered = filtered_resp.json()
    assert filtered["total_records"] == 2111
    assert filtered["filtered_records"] == 351

    # Threshold testing endpoint
    thresh_resp = client.post(
        "/api/analytics/threshold-test",
        json={
            "category": "All",
            "thresholds": {
                "higher_activity_min_faf": 2.0,
                "higher_activity_max_tue": 0.75,
                "higher_activity_min_fcvc": 2.0,
                "lower_activity_max_faf": 0.5,
                "lower_activity_min_tue": 1.0,
                "lower_activity_include_favc": True,
            },
        },
    )
    assert thresh_resp.status_code == 200
    t_data = thresh_resp.json()
    assert t_data["total_evaluated"] == 2111
    assert sum(p["count"] for p in t_data["overall_profiles"]) == 2111

    # Research insights endpoint
    insights_resp = client.get("/api/analytics/research-insights")
    assert insights_resp.status_code == 200
    assert insights_resp.json()["total_records"] == 2111


def test_settings_cors_and_bundled_csv():
    from app.config import Settings

    csv_path = Path(settings.default_dataset_path)
    assert csv_path.exists()
    assert csv_path.parent.name == "data"

    custom = Settings(
        cors_origins="https://lifestyle-analytics.vercel.app/, https://preview.netlify.app"
    )
    assert custom.cors_origins == [
        "https://lifestyle-analytics.vercel.app",
        "https://preview.netlify.app",
    ]
