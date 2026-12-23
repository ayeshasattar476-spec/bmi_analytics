"""Validation of uploaded CSV files (file name and size) before they are parsed."""

from fastapi import HTTPException


class UploadValidator:
    """Checks the basic properties of an uploaded file and raises HTTP errors when invalid."""

    def __init__(self, max_mb: int, allowed_extension: str = ".csv") -> None:
        self._max_bytes = max_mb * 1024 * 1024
        self._max_mb = max_mb
        self._extension = allowed_extension

    def validate_filename(self, filename: str | None) -> None:
        if not filename or not filename.lower().endswith(self._extension):
            raise HTTPException(status_code=400, detail="Please upload a valid .csv file.")

    def validate_size(self, raw_bytes: bytes) -> None:
        if len(raw_bytes) > self._max_bytes:
            raise HTTPException(
                status_code=413,
                detail=f"CSV file exceeds maximum allowed size of {self._max_mb} MB.",
            )
