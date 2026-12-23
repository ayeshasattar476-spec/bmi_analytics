"""Application configuration and default configurable profile thresholds."""

import os
from pathlib import Path
from typing import Annotated
from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent

_BUNDLED_CSV = BASE_DIR / "data" / "ObesityDataSet_raw_and_data_sinthetic.csv"
_ROOT_CSV = PROJECT_ROOT / "data" / "ObesityDataSet_raw_and_data_sinthetic.csv"
DEFAULT_CSV_PATH = _BUNDLED_CSV if _BUNDLED_CSV.exists() else _ROOT_CSV

_DEFAULT_DB_PATH = (
    "/tmp/lifestyle_analytics.db"
    if os.environ.get("VERCEL")
    else (BASE_DIR / "lifestyle_analytics.db").as_posix()
)


class Settings(BaseSettings):
    """Runtime settings supporting SQLite by default and MySQL/PostgreSQL via DATABASE_URL."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "Lifestyle & BMI Analytics API"
    app_version: str = "1.0.0"
    database_url: str = f"sqlite:///{_DEFAULT_DB_PATH}"
    default_dataset_path: str = str(DEFAULT_CSV_PATH)

    # Vercel serverless functions reject request bodies above ~4.5 MB, so keep uploads below that.
    max_upload_mb: int = 4

    # Supports comma-separated string or JSON list via CORS_ORIGINS env var
    cors_origins: Annotated[list[str], NoDecode] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    # Configurable default thresholds for descriptive lifestyle profiles
    higher_activity_min_faf: float = 1.5
    higher_activity_max_tue: float = 1.0
    higher_activity_min_fcvc: float = 2.0
    lower_activity_max_faf: float = 0.75
    lower_activity_min_tue: float = 1.0
    lower_activity_include_favc: bool = True

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value):
        if isinstance(value, str):
            stripped = value.strip()
            if stripped.startswith("["):
                import json

                items = json.loads(stripped)
                return [str(item).strip().rstrip("/") for item in items if str(item).strip()]
            return [item.strip().rstrip("/") for item in stripped.split(",") if item.strip()]
        if isinstance(value, list):
            return [str(item).strip().rstrip("/") for item in value if str(item).strip()]
        return value


settings = Settings()
