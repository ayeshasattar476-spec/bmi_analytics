"""SQLAlchemy ORM models designed for seamless SQLite-to-MySQL portability."""

from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class DatasetImport(Base):
    """Metadata for an imported UCI or custom CSV dataset."""

    __tablename__ = "dataset_imports"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    source_type: Mapped[str] = mapped_column(String(64), nullable=False, default="uploaded_csv")
    row_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    schema_json: Mapped[str] = mapped_column(Text, nullable=False, default="[]")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    imported_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    records: Mapped[list["ObesityRecord"]] = relationship(
        "ObesityRecord",
        back_populates="dataset_import",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<DatasetImport id={self.id} file={self.filename!r} rows={self.row_count}>"


class ObesityRecord(Base):
    """Individual record from the UCI Obesity & Lifestyle dataset."""

    __tablename__ = "obesity_records"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    dataset_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("dataset_imports.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Demographic and anthropometric attributes
    gender: Mapped[str] = mapped_column(String(32), nullable=False)
    age: Mapped[float] = mapped_column(Float, nullable=False)
    height_m: Mapped[float] = mapped_column(Float, nullable=False)
    weight_kg: Mapped[float] = mapped_column(Float, nullable=False)
    bmi: Mapped[float] = mapped_column(Float, nullable=False)
    family_history_with_overweight: Mapped[str] = mapped_column(String(16), nullable=False)

    # Eating & lifestyle attributes
    favc: Mapped[str] = mapped_column(String(16), nullable=False)  # High-caloric food
    fcvc: Mapped[float] = mapped_column(Float, nullable=False)     # Vegetable frequency (1-3)
    ncp: Mapped[float] = mapped_column(Float, nullable=False)      # Main meals (1-4)
    caec: Mapped[str] = mapped_column(String(32), nullable=False)  # Snacking between meals
    smoke: Mapped[str] = mapped_column(String(16), nullable=False)
    ch2o: Mapped[float] = mapped_column(Float, nullable=False)     # Daily water (1-3)
    scc: Mapped[str] = mapped_column(String(16), nullable=False)   # Calorie monitoring
    faf: Mapped[float] = mapped_column(Float, nullable=False)      # Physical activity (0-3)
    tue: Mapped[float] = mapped_column(Float, nullable=False)      # Technology usage (0-2)
    calc: Mapped[str] = mapped_column(String(32), nullable=False)  # Alcohol consumption
    mtrans: Mapped[str] = mapped_column(String(64), nullable=False) # Transportation

    # Target obesity category from dataset
    nobeyesdad: Mapped[str] = mapped_column(String(64), nullable=False, index=True)

    dataset_import: Mapped["DatasetImport"] = relationship("DatasetImport", back_populates="records")

    # ---- behaviour (methods) ------------------------------------------------
    @property
    def eats_high_calorie_food(self) -> bool:
        """True when the record reports frequent high-caloric food consumption."""
        return self.favc.strip().lower() == "yes"

    @property
    def snacks_frequently(self) -> bool:
        """True when snacking between meals is 'Frequently' or 'Always'."""
        return self.caec in {"Frequently", "Always"}

    def __repr__(self) -> str:
        return f"<ObesityRecord id={self.id} category={self.nobeyesdad} bmi={self.bmi}>"
