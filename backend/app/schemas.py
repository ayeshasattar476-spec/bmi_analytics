"""Pydantic request and response schemas with strict validation."""

from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field, model_validator


class BmiCalculateRequest(BaseModel):
    """Input payload for BMI calculation."""

    height_cm: float = Field(..., gt=50, le=260, description="Height in centimeters (50-260 cm)")
    weight_kg: float = Field(..., gt=15, le=350, description="Weight in kilograms (15-350 kg)")
    age: Optional[int] = Field(None, ge=2, le=120, description="Optional age in years")
    gender: Optional[Literal["Female", "Male", "Other", "Prefer not to say"]] = None


class BmiScaleBand(BaseModel):
    label: str
    min_bmi: float
    max_bmi: Optional[float]
    color: str


class BmiCalculateResponse(BaseModel):
    bmi: float
    category: str
    is_pediatric_or_adolescent: bool
    age_notice: Optional[str]
    explanation: str
    screening_disclaimer: str
    scale_bands: list[BmiScaleBand]
    marker_percent: float


class ProfileThresholds(BaseModel):
    """Configurable thresholds for descriptive lifestyle profile classification."""

    higher_activity_min_faf: float = Field(1.5, ge=0.0, le=3.0)
    higher_activity_max_tue: float = Field(1.0, ge=0.0, le=2.0)
    higher_activity_min_fcvc: float = Field(2.0, ge=1.0, le=3.0)
    lower_activity_max_faf: float = Field(0.75, ge=0.0, le=3.0)
    lower_activity_min_tue: float = Field(1.0, ge=0.0, le=2.0)
    lower_activity_include_favc: bool = Field(True)

    @model_validator(mode="after")
    def validate_threshold_order(self):
        if self.lower_activity_max_faf >= self.higher_activity_min_faf:
            raise ValueError(
                "lower_activity_max_faf must be strictly less than higher_activity_min_faf "
                "to prevent overlapping classification rules."
            )
        return self


class LifestyleAnalysisRequest(BaseModel):
    """Input payload for the 7-factor lifestyle questionnaire."""

    faf: float = Field(..., ge=0.0, le=3.0, description="Physical activity frequency (0-3 scale)")
    favc: Literal["yes", "no"] = Field(..., description="Frequent high-calorie food consumption")
    fcvc: float = Field(..., ge=1.0, le=3.0, description="Vegetable consumption frequency (1-3 scale)")
    tue: float = Field(..., ge=0.0, le=2.0, description="Technology usage time (0-2 scale)")
    caec: Literal["no", "Sometimes", "Frequently", "Always"] = Field(
        ..., description="Eating between meals"
    )
    ch2o: float = Field(..., ge=1.0, le=3.0, description="Daily water consumption (1-3 scale)")
    ncp: float = Field(..., ge=1.0, le=4.0, description="Number of main meals (1-4)")
    thresholds: Optional[ProfileThresholds] = None


class LifestyleObservation(BaseModel):
    domain: str
    level: str
    summary: str


class LifestyleAnalysisResponse(BaseModel):
    profile: Literal["Higher-activity profile", "Lower-activity profile", "Mixed profile"]
    profile_rationale: str
    lifestyle_summary: str
    physical_activity_observations: LifestyleObservation
    dietary_habit_observations: LifestyleObservation
    screen_time_observations: LifestyleObservation
    thresholds_used: ProfileThresholds
    non_diagnostic_disclaimer: str


class ColumnSchemaInfo(BaseModel):
    name: str
    detected_type: str
    description: str
    sample_values: list[str]
    null_count: int


class DatasetStatusResponse(BaseModel):
    loaded: bool
    dataset_id: Optional[int] = None
    filename: Optional[str] = None
    source_type: Optional[str] = None
    row_count: int = 0
    imported_at: Optional[datetime] = None
    columns: list[ColumnSchemaInfo] = []


class CategoryStat(BaseModel):
    category: str
    display_name: str
    count: int
    percentage: float
    avg_bmi: float
    avg_age: float
    avg_faf: float
    std_faf: float
    avg_fcvc: float
    std_fcvc: float
    avg_tue: float
    std_tue: float
    avg_ch2o: float
    avg_ncp: float
    favc_yes_pct: float
    caec_frequent_or_always_pct: float
    higher_activity_pct: float
    mixed_profile_pct: float
    lower_activity_pct: float


class ProfileCount(BaseModel):
    profile: str
    count: int
    percentage: float


class CaecBreakdown(BaseModel):
    level: str
    count: int
    percentage: float


class DashboardAnalyticsResponse(BaseModel):
    dataset_loaded: bool
    dataset_filename: Optional[str]
    source_type: Optional[str]
    selected_category: str
    available_categories: list[str]
    total_records: int
    filtered_records: int
    avg_faf: float
    avg_tue: float
    favc_yes_percentage: float
    avg_fcvc: float
    avg_ch2o: float
    avg_ncp: float
    avg_bmi: float
    category_distribution: list[CategoryStat]
    profile_distribution: list[ProfileCount]
    caec_distribution: list[CaecBreakdown]
    thresholds_used: ProfileThresholds


class ThresholdTestRequest(BaseModel):
    thresholds: ProfileThresholds
    category: Optional[str] = "All"


class CategoryProfileShift(BaseModel):
    category: str
    display_name: str
    total: int
    higher_activity_count: int
    higher_activity_pct: float
    mixed_count: int
    mixed_pct: float
    lower_activity_count: int
    lower_activity_pct: float


class ThresholdTestResponse(BaseModel):
    total_evaluated: int
    selected_category: str
    thresholds_used: ProfileThresholds
    overall_profiles: list[ProfileCount]
    category_breakdown: list[CategoryProfileShift]
    baseline_profiles: list[ProfileCount]


class ResearchInsightsResponse(BaseModel):
    dataset_loaded: bool
    total_records: int
    category_analysis: list[CategoryStat]
    variation_summary: dict
    profile_summary: list[ProfileCount]
    comparison_highlights: dict
    default_thresholds: ProfileThresholds
