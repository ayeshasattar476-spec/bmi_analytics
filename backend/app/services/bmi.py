"""BMI calculation and standard adult screening categorization logic."""

from typing import Optional
from app.schemas import BmiCalculateResponse, BmiScaleBand


ADULT_BMI_BANDS = [
    BmiScaleBand(label="Underweight", min_bmi=0.0, max_bmi=18.5, color="#3b82f6"),
    BmiScaleBand(label="Normal weight", min_bmi=18.5, max_bmi=25.0, color="#10b981"),
    BmiScaleBand(label="Overweight", min_bmi=25.0, max_bmi=30.0, color="#f59e0b"),
    BmiScaleBand(label="Obesity Class I", min_bmi=30.0, max_bmi=35.0, color="#f97316"),
    BmiScaleBand(label="Obesity Class II", min_bmi=35.0, max_bmi=40.0, color="#ef4444"),
    BmiScaleBand(label="Obesity Class III", min_bmi=40.0, max_bmi=None, color="#991b1b"),
]

SCREENING_DISCLAIMER = (
    "BMI is a population-level anthropometric screening measure derived solely from height and weight. "
    "It does not measure body fat distribution, muscle mass, metabolic health, or lifestyle behaviors, "
    "and it is not a medical diagnosis."
)


def classify_adult_bmi(bmi: float) -> tuple[str, str]:
    """Classify an adult BMI value into standard WHO/CDC categories.

    Standard thresholds:
    - Underweight: < 18.5
    - Normal weight: 18.5 - 24.9
    - Overweight: 25.0 - 29.9
    - Obesity Class I: 30.0 - 34.9
    - Obesity Class II: 35.0 - 39.9
    - Obesity Class III: >= 40.0
    """
    rounded = round(bmi, 1)
    if rounded < 18.5:
        return (
            "Underweight",
            "A BMI below 18.5 falls within the adult Underweight screening range. "
            "Lifestyle factors such as meal regularity, caloric intake, and physical conditioning vary widely across individuals.",
        )
    if rounded <= 24.9:
        return (
            "Normal weight",
            "A BMI between 18.5 and 24.9 falls within the standard adult Normal weight screening range. "
            "Research shows that individuals in this range still exhibit diverse dietary and physical activity patterns.",
        )
    if rounded <= 29.9:
        return (
            "Overweight",
            "A BMI between 25.0 and 29.9 falls within the adult Overweight screening range. "
            "BMI alone does not distinguish between lean mass and adipose tissue or reflect daily movement and nutrition habits.",
        )
    if rounded <= 34.9:
        return (
            "Obesity Class I",
            "A BMI between 30.0 and 34.9 falls within the adult Obesity Class I screening range. "
            "Within this category, individuals show measurable variation in physical activity, screen time, and dietary composition.",
        )
    if rounded <= 39.9:
        return (
            "Obesity Class II",
            "A BMI between 35.0 and 39.9 falls within the adult Obesity Class II screening range. "
            "Contextualizing BMI with multi-factor lifestyle indicators helps characterize behavioral patterns beyond weight alone.",
        )
    return (
        "Obesity Class III",
        "A BMI of 40.0 or above falls within the adult Obesity Class III screening range. "
        "As with all BMI categories, this number is a screening indicator rather than a clinical assessment of health or lifestyle.",
    )


def calculate_bmi_result(
    height_cm: float,
    weight_kg: float,
    age: Optional[int] = None,
    gender: Optional[str] = None,
) -> BmiCalculateResponse:
    """Compute BMI = Weight (kg) / Height (m)^2 and build screening response."""
    height_m = height_cm / 100.0
    bmi_raw = weight_kg / (height_m ** 2)
    bmi_rounded = round(bmi_raw, 2)

    is_under_20 = age is not None and age < 20
    adult_category, adult_explanation = classify_adult_bmi(bmi_rounded)

    if is_under_20:
        category = "Pediatric / Adolescent (Percentile Required)"
        age_notice = (
            f"Age {age} was entered (under 20 years). Standard adult BMI cutoffs ({adult_category} on the adult scale) "
            "should NOT be used for children or adolescents because body composition changes with growth. "
            "Instead, age- and sex-specific BMI-for-age percentiles (e.g., CDC or WHO growth charts) are required."
        )
        explanation = (
            f"Your calculated BMI value is {bmi_rounded:.1f} kg/m². Because the entered age is under 20, "
            "adult category labels are withheld from primary classification and must be evaluated using "
            "age- and sex-specific BMI percentile charts by a qualified clinician."
        )
    else:
        category = adult_category
        age_notice = None
        explanation = adult_explanation
        if gender:
            explanation += f" (Recorded demographic context: {gender}.)"

    # Map BMI onto [12, 48] visual scale range as percentage [0, 100]
    clamped = max(12.0, min(48.0, bmi_rounded))
    marker_percent = round(((clamped - 12.0) / (48.0 - 12.0)) * 100.0, 2)

    return BmiCalculateResponse(
        bmi=bmi_rounded,
        category=category,
        is_pediatric_or_adolescent=is_under_20,
        age_notice=age_notice,
        explanation=explanation,
        screening_disclaimer=SCREENING_DISCLAIMER,
        scale_bands=ADULT_BMI_BANDS,
        marker_percent=marker_percent,
    )
