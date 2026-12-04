"""CSV parser, validator, schema inspector, and database importer for the UCI Obesity Dataset."""

import csv
import io
import json
from pathlib import Path
from typing import Iterable
from sqlalchemy.orm import Session

from app.models import DatasetImport, ObesityRecord
from app.schemas import ColumnSchemaInfo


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

VALID_OBESITY_CATEGORIES = {
    "Insufficient_Weight",
    "Normal_Weight",
    "Overweight_Level_I",
    "Overweight_Level_II",
    "Obesity_Type_I",
    "Obesity_Type_II",
    "Obesity_Type_III",
}


class CsvValidationError(Exception):
    """Raised when an uploaded or local CSV file fails structural or type validation."""


def _decode_csv_bytes(raw_bytes: bytes) -> str:
    """Decode CSV bytes safely across UTF-8 BOM, UTF-8, or Latin-1."""
    if not raw_bytes or not raw_bytes.strip():
        raise CsvValidationError("The CSV file is empty.")
    for encoding in ("utf-8-sig", "utf-8", "latin-1"):
        try:
            return raw_bytes.decode(encoding)
        except UnicodeDecodeError:
            continue
    raise CsvValidationError("Unable to decode CSV file. Please upload a UTF-8 or ASCII CSV file.")


def _parse_float(row: dict, column: str, row_num: int, min_val: float | None = None, max_val: float | None = None) -> float:
    raw_val = row.get(column)
    if raw_val is None or str(raw_val).strip() == "":
        raise CsvValidationError(f"Row {row_num}: Missing value in numeric column '{column}'.")
    try:
        val = float(str(raw_val).strip())
    except ValueError as exc:
        raise CsvValidationError(
            f"Row {row_num}: Invalid numeric value '{raw_val}' in column '{column}'."
        ) from exc
    if min_val is not None and val < min_val:
        raise CsvValidationError(
            f"Row {row_num}: Value {val} in column '{column}' is below minimum {min_val}."
        )
    if max_val is not None and val > max_val:
        raise CsvValidationError(
            f"Row {row_num}: Value {val} in column '{column}' exceeds maximum {max_val}."
        )
    return val


def _parse_str(row: dict, column: str, row_num: int) -> str:
    raw_val = row.get(column)
    if raw_val is None or str(raw_val).strip() == "":
        raise CsvValidationError(f"Row {row_num}: Missing value in categorical column '{column}'.")
    return str(raw_val).strip()


def inspect_csv_schema(rows: Iterable[dict], fieldnames: list[str]) -> list[ColumnSchemaInfo]:
    """Identify columns, detected data types, and sample values from parsed CSV rows."""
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
                if s not in samples and len(samples) < 4:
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


def import_csv_bytes(
    db: Session,
    raw_bytes: bytes,
    filename: str,
    source_type: str = "uploaded_csv",
) -> DatasetImport:
    """Parse, validate, and persist a UCI Obesity CSV dataset into the database."""
    text = _decode_csv_bytes(raw_bytes)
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

    parsed_records: list[ObesityRecord] = []
    for idx, row in enumerate(raw_rows, start=2):
        # Detect rows with extra unmapped columns or ragged rows
        if None in row:
            raise CsvValidationError(f"Row {idx}: Malformed CSV row with unexpected extra columns.")

        gender = _parse_str(row, "Gender", idx)
        age = _parse_float(row, "Age", idx, min_val=1.0, max_val=120.0)
        height_m = _parse_float(row, "Height", idx, min_val=0.4, max_val=2.6)
        weight_kg = _parse_float(row, "Weight", idx, min_val=10.0, max_val=400.0)
        family_history = _parse_str(row, "family_history_with_overweight", idx)
        favc = _parse_str(row, "FAVC", idx).lower()
        if favc not in {"yes", "no"}:
            raise CsvValidationError(f"Row {idx}: Column 'FAVC' must be 'yes' or 'no', got '{favc}'.")

        fcvc = _parse_float(row, "FCVC", idx, min_val=0.0, max_val=5.0)
        ncp = _parse_float(row, "NCP", idx, min_val=0.5, max_val=10.0)
        caec = _parse_str(row, "CAEC", idx)
        smoke = _parse_str(row, "SMOKE", idx).lower()
        ch2o = _parse_float(row, "CH2O", idx, min_val=0.0, max_val=5.0)
        scc = _parse_str(row, "SCC", idx).lower()
        faf = _parse_float(row, "FAF", idx, min_val=0.0, max_val=5.0)
        tue = _parse_float(row, "TUE", idx, min_val=0.0, max_val=5.0)
        calc = _parse_str(row, "CALC", idx)
        mtrans = _parse_str(row, "MTRANS", idx)
        nobeyesdad = _parse_str(row, "NObeyesdad", idx)

        if nobeyesdad not in VALID_OBESITY_CATEGORIES:
            raise CsvValidationError(
                f"Row {idx}: Unrecognized NObeyesdad category '{nobeyesdad}'. "
                f"Expected one of: {', '.join(sorted(VALID_OBESITY_CATEGORIES))}."
            )

        bmi = round(weight_kg / (height_m ** 2), 2)

        parsed_records.append(
            ObesityRecord(
                gender=gender,
                age=age,
                height_m=height_m,
                weight_kg=weight_kg,
                bmi=bmi,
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
        )

    schema_info = inspect_csv_schema(raw_rows, cleaned_headers)
    schema_json = json.dumps([s.model_dump() for s in schema_info])

    # Mark previous dataset imports inactive and save the new active dataset atomically
    db.query(DatasetImport).update({DatasetImport.is_active: False})

    dataset_import = DatasetImport(
        filename=filename,
        source_type=source_type,
        row_count=len(parsed_records),
        schema_json=schema_json,
        is_active=True,
    )
    db.add(dataset_import)
    db.flush()

    for rec in parsed_records:
        rec.dataset_id = dataset_import.id

    db.bulk_save_objects(parsed_records)
    db.commit()
    db.refresh(dataset_import)
    return dataset_import


def import_csv_from_path(db: Session, csv_path: Path, source_type: str = "official_uci") -> DatasetImport:
    """Read a local CSV file from disk and import it into the database."""
    if not csv_path.exists() or not csv_path.is_file():
        raise CsvValidationError(f"Dataset file not found at path: {csv_path}")
    raw_bytes = csv_path.read_bytes()
    return import_csv_bytes(db=db, raw_bytes=raw_bytes, filename=csv_path.name, source_type=source_type)
