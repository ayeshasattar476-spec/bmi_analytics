"""BMI calculation and standard adult screening categorization (object-oriented)."""

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Optional

from app.schemas import BmiCalculateResponse, BmiScaleBand


@dataclass(frozen=True)
class BmiCategoryRule:
    """One adult BMI category: upper limit (inclusive, on a 1-decimal value) and its explanation."""

    name: str
    upper_limit: Optional[float]
    explanation: str


class BaseCalculator(ABC):
    """Abstract base for health calculators: each one produces a response object from raw inputs."""

    @abstractmethod
    def calculate(self, *args, **kwargs):
        """Run the calculation and return the response."""


class BMICalculator(BaseCalculator):
    """Computes BMI and builds the screening response.

    Formula: ``BMI = weight (kg) / height (m)^2``.
    """

    SCALE_MIN = 12.0
    SCALE_MAX = 48.0

    SCREENING_DISCLAIMER = (
        "BMI is a population-level anthropometric screening measure derived solely from height and weight. "
        "It does not measure body fat distribution, muscle mass, metabolic health, or lifestyle behaviors, "
        "and it is not a medical diagnosis."
    )

    SCALE_BANDS = [
        BmiScaleBand(label="Underweight", min_bmi=0.0, max_bmi=18.5, color="#3b82f6"),
        BmiScaleBand(label="Normal weight", min_bmi=18.5, max_bmi=25.0, color="#10b981"),
        BmiScaleBand(label="Overweight", min_bmi=25.0, max_bmi=30.0, color="#f59e0b"),
        BmiScaleBand(label="Obesity Class I", min_bmi=30.0, max_bmi=35.0, color="#f97316"),
        BmiScaleBand(label="Obesity Class II", min_bmi=35.0, max_bmi=40.0, color="#ef4444"),
        BmiScaleBand(label="Obesity Class III", min_bmi=40.0, max_bmi=None, color="#991b1b"),
    ]

    # Ordered from lowest to highest BMI. A value belongs to the first rule whose limit it does not exceed.
    CATEGORY_RULES = [
        BmiCategoryRule(
            "Underweight",
            18.4,
            "A BMI below 18.5 falls within the adult Underweight screening range. "
            "Lifestyle factors such as meal regularity, caloric intake, and physical conditioning vary widely across individuals.",
        ),
        BmiCategoryRule(
            "Normal weight",
            24.9,
            "A BMI between 18.5 and 24.9 falls within the standard adult Normal weight screening range. "
            "Research shows that individuals in this range still exhibit diverse dietary and physical activity patterns.",
        ),
        BmiCategoryRule(
            "Overweight",
            29.9,
            "A BMI between 25.0 and 29.9 falls within the adult Overweight screening range. "
            "BMI alone does not distinguish between lean mass and adipose tissue or reflect daily movement and nutrition habits.",
        ),
        BmiCategoryRule(
            "Obesity Class I",
            34.9,
            "A BMI between 30.0 and 34.9 falls within the adult Obesity Class I screening range. "
            "Within this category, individuals show measurable variation in physical activity, screen time, and dietary composition.",
        ),
        BmiCategoryRule(
            "Obesity Class II",
            39.9,
            "A BMI between 35.0 and 39.9 falls within the adult Obesity Class II screening range. "
            "Contextualizing BMI with multi-factor lifestyle indicators helps characterize behavioral patterns beyond weight alone.",
        ),
        BmiCategoryRule(
            "Obesity Class III",
            None,
            "A BMI of 40.0 or above falls within the adult Obesity Class III screening range. "
            "As with all BMI categories, this number is a screening indicator rather than a clinical assessment of health or lifestyle.",
        ),
    ]

    # ---- core calculations -------------------------------------------------
    @staticmethod
    def compute_bmi(height_cm: float, weight_kg: float) -> float:
        """Return BMI rounded to 2 decimals."""
        height_m = height_cm / 100.0
        return round(weight_kg / (height_m ** 2), 2)

    @classmethod
    def classify_adult(cls, bmi: float) -> tuple[str, str]:
        """Return (category, explanation) using standard adult WHO/CDC cut-offs."""
        rounded = round(bmi, 1)
        for rule in cls.CATEGORY_RULES:
            if rule.upper_limit is None or rounded <= rule.upper_limit:
                return rule.name, rule.explanation
        raise RuntimeError("unreachable: last rule has no upper limit")  # pragma: no cover

    @classmethod
    def marker_percent(cls, bmi: float) -> float:
        """Map a BMI value onto the visual scale as a 0-100 percentage."""
        clamped = max(cls.SCALE_MIN, min(cls.SCALE_MAX, bmi))
        return round(((clamped - cls.SCALE_MIN) / (cls.SCALE_MAX - cls.SCALE_MIN)) * 100.0, 2)

    # ---- full response -----------------------------------------------------
    def calculate(
        self,
        height_cm: float,
        weight_kg: float,
        age: Optional[int] = None,
        gender: Optional[str] = None,
    ) -> BmiCalculateResponse:
        """Compute BMI and build the complete screening response."""
        bmi = self.compute_bmi(height_cm, weight_kg)
        is_under_20 = age is not None and age < 20
        adult_category, adult_explanation = self.classify_adult(bmi)

        if is_under_20:
            category = "Pediatric / Adolescent (Percentile Required)"
            age_notice = (
                f"Age {age} was entered (under 20 years). Standard adult BMI cutoffs ({adult_category} on the adult scale) "
                "should NOT be used for children or adolescents because body composition changes with growth. "
                "Instead, age- and sex-specific BMI-for-age percentiles (e.g., CDC or WHO growth charts) are required."
            )
            explanation = (
                f"Your calculated BMI value is {bmi:.1f} kg/m². Because the entered age is under 20, "
                "adult category labels are withheld from primary classification and must be evaluated using "
                "age- and sex-specific BMI percentile charts by a qualified clinician."
            )
        else:
            category = adult_category
            age_notice = None
            explanation = adult_explanation
            if gender:
                explanation += f" (Recorded demographic context: {gender}.)"

        return BmiCalculateResponse(
            bmi=bmi,
            category=category,
            is_pediatric_or_adolescent=is_under_20,
            age_notice=age_notice,
            explanation=explanation,
            screening_disclaimer=self.SCREENING_DISCLAIMER,
            scale_bands=self.SCALE_BANDS,
            marker_percent=self.marker_percent(bmi),
        )
