"""CSV parser, validator, schema inspector and database importer (object-oriented)."""

import csv
import io
import json
from pathlib import Path
from typing import Iterable, Optional

from sqlalchemy.orm import Session

from app.models import DatasetImport, ObesityRecord
from app.schemas import ColumnSchemaInfo
from app.services.base import BaseService
from app.services.categories import CATEGORIES


REQUIRED_COLUMNS = [
    "Gender",
    "Age",
    "Height",
    "Weight",
    "family_history_with_overweight",
    "FAVC",
    "FCVC",
    "NCP",
    "CAEC",
    "SMOKE",
    "CH2O",
    "SCC",
    "FAF",
    "TUE",
    "CALC",
    "MTRANS",
    "NObeyesdad",
]

COLUMN_DESCRIPTIONS = {
    "Gender": ("Categorical (String)", "Biological sex recorded in dataset (Female / Male)"),
    "Age": ("Numeric (Float)", "Age in years (includes continuous synthetic SMOTE values)"),
    "Height": ("Numeric (Float)", "Height in meters"),
    "Weight": ("Numeric (Float)", "Weight in kilograms"),
    "family_history_with_overweight": ("Binary Categorical (String)", "Family history of overweight (yes / no)"),
    "FAVC": ("Binary Categorical (String)", "Frequent consumption of high-caloric food (yes / no)"),
    "FCVC": ("Ordinal / Continuous Float (1–3)", "Frequency of consumption of vegetables"),
    "NCP": ("Ordinal / Continuous Float (1–4)", "Number of main meals per day"),
    "CAEC": ("Ordinal Categorical (String)", "Consumption of food between meals (no / Sometimes / Frequently / Always)"),
    "SMOKE": ("Binary Categorical (String)", "Smoking status (yes / no)"),
    "CH2O": ("Ordinal / Continuous Float (1–3)", "Daily water consumption indicator"),
    "SCC": ("Binary Categorical (String)", "Calorie consumption monitoring (yes / no)"),
    "FAF": ("Ordinal / Continuous Float (0–3)", "Physical activity frequency indicator"),
    "TUE": ("Ordinal / Continuous Float (0–2)", "Time using technology devices indicator"),
    "CALC": ("Ordinal Categorical (String)", "Alcohol consumption frequency"),
    "MTRANS": ("Nominal Categorical (String)", "Primary transportation mode"),
    "NObeyesdad": ("Target Categorical (String)", "Annotated obesity/weight category (7 classes)"),
}

VALID_OBESITY_CATEGORIES = CATEGORIES.keys


class CsvValidationError(Exception):
    """Raised when an uploaded or local CSV file fails structural or type validation."""


class CsvRowParser:
    """Validates one CSV row and converts it into an ``ObesityRecord`` object."""

    def __init__(self, row: dict, row_num: int) -> None:
        self._row = row
        self._row_num = row_num

    # ---- field helpers -----------------------------------------------------
    def _float(self, column: str, min_val: Optional[float] = None, max_val: Optional[float] = None) -> float:
        raw_val = self._row.get(column)
        if raw_val is None or str(raw_val).strip() == "":
            raise CsvValidationError(f"Row {self._row_num}: Missing value in numeric column '{column}'.")
        try:
            val = float(str(raw_val).strip())
        except ValueError as exc:
            raise CsvValidationError(
                f"Row {self._row_num}: Invalid numeric value '{raw_val}' in column '{column}'."
            ) from exc
        if min_val is not None and val < min_val:
            raise CsvValidationError(
                f"Row {self._row_num}: Value {val} in column '{column}' is below minimum {min_val}."
            )
        if max_val is not None and val > max_val:
            raise CsvValidationError(
                f"Row {self._row_num}: Value {val} in column '{column}' exceeds maximum {max_val}."
            )
        return val

    def _str(self, column: str) -> str:
        raw_val = self._row.get(column)
        if raw_val is None or str(raw_val).strip() == "":
            raise CsvValidationError(
                f"Row {self._row_num}: Missing value in categorical column '{column}'."
            )
        return str(raw_val).strip()

    # ---- main entry --------------------------------------------------------
    def parse(self) -> ObesityRecord:
        """Validate the row and return a new ``ObesityRecord``."""
        if None in self._row:
            raise CsvValidationError(
                f"Row {self._row_num}: Malformed CSV row with unexpected extra columns."
            )

        gender = self._str("Gender")
        age = self._float("Age", min_val=1.0, max_val=120.0)
        height_m = self._float("Height", min_val=0.4, max_val=2.6)
        weight_kg = self._float("Weight", min_val=10.0, max_val=400.0)
        family_history = self._str("family_history_with_overweight")
        favc = self._str("FAVC").lower()
        if favc not in {"yes", "no"}:
            raise CsvValidationError(
                f"Row {self._row_num}: Column 'FAVC' must be 'yes' or 'no', got '{favc}'."
            )

        fcvc = self._float("FCVC", min_val=0.0, max_val=5.0)
        ncp = self._float("NCP", min_val=0.5, max_val=10.0)
        caec = self._str("CAEC")
        smoke = self._str("SMOKE").lower()
        ch2o = self._float("CH2O", min_val=0.0, max_val=5.0)
        scc = self._str("SCC").lower()
        faf = self._float("FAF", min_val=0.0, max_val=5.0)
        tue = self._float("TUE", min_val=0.0, max_val=5.0)
        calc = self._str("CALC")
        mtrans = self._str("MTRANS")
        nobeyesdad = self._str("NObeyesdad")

        if nobeyesdad not in VALID_OBESITY_CATEGORIES:
            raise CsvValidationError(
                f"Row {self._row_num}: Unrecognized NObeyesdad category '{nobeyesdad}'. "
                f"Expected one of: {', '.join(sorted(VALID_OBESITY_CATEGORIES))}."
            )

        return ObesityRecord(
            gender=gender,
            age=age,
            height_m=height_m,
            weight_kg=weight_kg,
            bmi=round(weight_kg / (height_m ** 2), 2),
            family_history_with_overweight=family_history,
            favc=favc,
            fcvc=fcvc,
            ncp=ncp,
            caec=caec,
            smoke=smoke,
            ch2o=ch2o,
            scc=scc,
            faf=faf,
            tue=tue,
            calc=calc,
            mtrans=mtrans,
            nobeyesdad=nobeyesdad,
        )


class SchemaInspector:
    """Detects column types, descriptions and sample values from parsed CSV rows."""

    MAX_SAMPLES = 4

    def inspect(self, rows: Iterable[dict], fieldnames: list[str]) -> list[ColumnSchemaInfo]:
        rows_list = list(rows)
        schema: list[ColumnSchemaInfo] = []
        for col in fieldnames:
            detected_type, description = COLUMN_DESCRIPTIONS.get(
                col, ("String / Unknown", "Additional dataset column")
            )
            samples: list[str] = []
            null_count = 0
            for r in rows_list:
                v = r.get(col)
                if v is None or str(v).strip() == "":
                    null_count += 1
                else:
                    s = str(v).strip()
                    if s not in samples and len(samples) < self.MAX_SAMPLES:
                        samples.append(s)
            schema.append(
                ColumnSchemaInfo(
                    name=col,
                    detected_type=detected_type,
                    description=description,
                    sample_values=samples,
                    null_count=null_count,
                )
            )
        return schema


class CsvDatasetLoader(BaseService):
    """Parses, validates and stores a UCI Obesity CSV dataset in the database."""

    def __init__(self, db: Session) -> None:
        super().__init__(db)
        self._inspector = SchemaInspector()

    @property
    def service_name(self) -> str:
        return "CSV Dataset Loader"

    @staticmethod
    def _decode(raw_bytes: bytes) -> str:
        """Decode CSV bytes across UTF-8 BOM, UTF-8 or Latin-1."""
        if not raw_bytes or not raw_bytes.strip():
            raise CsvValidationError("The CSV file is empty.")
        for encoding in ("utf-8-sig", "utf-8", "latin-1"):
            try:
                return raw_bytes.decode(encoding)
            except UnicodeDecodeError:
                continue
        raise CsvValidationError("Unable to decode CSV file. Please upload a UTF-8 or ASCII CSV file.")

    def import_bytes(self, raw_bytes: bytes, filename: str, source_type: str = "uploaded_csv") -> DatasetImport:
        """Parse, validate and persist CSV bytes; the new dataset becomes the active one."""
        text = self._decode(raw_bytes)
        reader = csv.DictReader(io.StringIO(text))

        if not reader.fieldnames:
            raise CsvValidationError("CSV file does not contain a header row.")

        cleaned_headers = [h.strip() for h in reader.fieldnames if h is not None]
        reader.fieldnames = cleaned_headers

        missing_cols = [col for col in REQUIRED_COLUMNS if col not in cleaned_headers]
        if missing_cols:
            raise CsvValidationError(
                f"CSV is missing required UCI dataset columns: {', '.join(missing_cols)}."
            )

        raw_rows = list(reader)
        if not raw_rows:
            raise CsvValidationError("CSV file contains headers but zero data rows.")

        records = [CsvRowParser(row, idx).parse() for idx, row in enumerate(raw_rows, start=2)]

        schema_json = json.dumps(
            [s.model_dump() for s in self._inspector.inspect(raw_rows, cleaned_headers)]
        )

        self.db.query(DatasetImport).update({DatasetImport.is_active: False})
        dataset_import = DatasetImport(
            filename=filename,
            source_type=source_type,
            row_count=len(records),
            schema_json=schema_json,
            is_active=True,
        )
        self.db.add(dataset_import)
        self.db.flush()

        for rec in records:
            rec.dataset_id = dataset_import.id

        self.db.bulk_save_objects(records)
        self.db.commit()
        self.db.refresh(dataset_import)
        return dataset_import

    def import_path(self, csv_path: Path, source_type: str = "official_uci") -> DatasetImport:
        """Read a CSV file from disk and import it."""
        if not csv_path.exists() or not csv_path.is_file():
            raise CsvValidationError(f"Dataset file not found at path: {csv_path}")
        return self.import_bytes(csv_path.read_bytes(), csv_path.name, source_type)
