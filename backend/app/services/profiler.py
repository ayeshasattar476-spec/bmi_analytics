"""Rule-based descriptive lifestyle profiler and behavioural observers (object-oriented)."""

from abc import ABC, abstractmethod
from typing import Optional

from app.config import settings
from app.schemas import (
    LifestyleAnalysisRequest,
    LifestyleAnalysisResponse,
    LifestyleObservation,
    ProfileThresholds,
)


NON_DIAGNOSTIC_DISCLAIMER = (
    "These lifestyle profiles ('Higher-activity profile', 'Lower-activity profile', and 'Mixed profile') "
    "are descriptive, rule-based analytical groupings defined for this research project using configurable thresholds. "
    "They are not medical diagnoses and do not predict clinical conditions or disease risk."
)


# --------------------------------------------------------------------------- observers
class LifestyleObserver(ABC):
    """Abstract observer: turns the questionnaire answers into one observation for one domain.

    Each concrete subclass overrides ``observe`` (polymorphism).
    """

    domain: str = ""

    @abstractmethod
    def observe(self, payload: LifestyleAnalysisRequest) -> LifestyleObservation:
        """Return the observation for this observer's domain."""

    def _build(self, level: str, summary: str) -> LifestyleObservation:
        return LifestyleObservation(domain=self.domain, level=level, summary=summary)


class PhysicalActivityObserver(LifestyleObserver):
    """Observes physical activity frequency (FAF, scale 0-3)."""

    domain = "Physical Activity (FAF)"

    def observe(self, payload: LifestyleAnalysisRequest) -> LifestyleObservation:
        faf = payload.faf
        if faf >= 2.0:
            level = "Frequent"
            summary = (
                f"Reported physical activity frequency (FAF = {faf:.1f}/3.0) indicates regular weekly movement "
                "(roughly 2 to 5 days per week)."
            )
        elif faf >= 1.0:
            level = "Moderate"
            summary = (
                f"Reported physical activity frequency (FAF = {faf:.1f}/3.0) indicates intermittent weekly "
                "exercise (roughly 1 to 2 days per week)."
            )
        else:
            level = "Low"
            summary = (
                f"Reported physical activity frequency (FAF = {faf:.1f}/3.0) reflects minimal structured "
                "weekly physical activity."
            )
        return self._build(level, summary)


class DietaryObserver(LifestyleObserver):
    """Observes dietary and hydration habits (FAVC, FCVC, CAEC, CH2O, NCP)."""

    domain = "Dietary & Hydration Habits (FAVC, FCVC, CAEC, CH2O, NCP)"

    def observe(self, payload: LifestyleAnalysisRequest) -> LifestyleObservation:
        notes = []
        if payload.favc == "yes":
            notes.append("frequent high-caloric food consumption (FAVC = yes)")
        else:
            notes.append("limited high-caloric food consumption (FAVC = no)")

        if payload.fcvc >= 2.5:
            notes.append(f"consistent vegetable intake (FCVC = {payload.fcvc:.1f}/3.0)")
        elif payload.fcvc >= 1.75:
            notes.append(f"moderate vegetable intake (FCVC = {payload.fcvc:.1f}/3.0)")
        else:
            notes.append(f"infrequent vegetable intake (FCVC = {payload.fcvc:.1f}/3.0)")

        notes.append(f"snacking between meals reported as '{payload.caec}'")
        notes.append(f"water intake indicator CH2O = {payload.ch2o:.1f}/3.0")
        notes.append(f"{payload.ncp:.1f} main meals per day (NCP)")

        if payload.favc == "no" and payload.fcvc >= 2.0 and payload.ch2o >= 2.0:
            level = "Nutrient-Balanced Pattern"
        elif payload.favc == "yes" and (payload.fcvc < 2.0 or payload.caec in ("Frequently", "Always")):
            level = "Calorie-Dense / Frequent Snacking Pattern"
        else:
            level = "Mixed Dietary Pattern"

        return self._build(level, "Dietary responses show " + ", ".join(notes) + ".")


class ScreenTimeObserver(LifestyleObserver):
    """Observes technology / screen time usage (TUE, scale 0-2)."""

    domain = "Technology & Screen Time (TUE)"

    def observe(self, payload: LifestyleAnalysisRequest) -> LifestyleObservation:
        tue = payload.tue
        if tue <= 0.5:
            level = "Low Screen Exposure"
            summary = (
                f"Technology usage indicator (TUE = {tue:.1f}/2.0) reflects lower daily recreational/device "
                "screen exposure (approximately 0–2 hours)."
            )
        elif tue <= 1.25:
            level = "Moderate Screen Exposure"
            summary = (
                f"Technology usage indicator (TUE = {tue:.1f}/2.0) reflects moderate daily device usage "
                "(approximately 3–5 hours)."
            )
        else:
            level = "High Screen Exposure"
            summary = (
                f"Technology usage indicator (TUE = {tue:.1f}/2.0) reflects extended daily device usage "
                "(above 5 hours)."
            )
        return self._build(level, summary)


# --------------------------------------------------------------------------- profiler
class LifestyleProfiler:
    """Classifies records / questionnaires into three descriptive lifestyle profiles.

    Rules (configurable through ``ProfileThresholds``):
      1. Higher-activity: FAF >= min_faf AND TUE <= max_tue AND FCVC >= min_fcvc
      2. Lower-activity:  FAF <= max_faf AND (TUE >= min_tue OR (include_favc AND FAVC == 'yes'))
      3. Mixed:           everything else
    """

    HIGHER = "Higher-activity profile"
    MIXED = "Mixed profile"
    LOWER = "Lower-activity profile"
    PROFILE_ORDER = [HIGHER, MIXED, LOWER]

    def __init__(self, thresholds: Optional[ProfileThresholds] = None) -> None:
        self._thresholds = thresholds or self.default_thresholds()
        self._observers: list[LifestyleObserver] = [
            PhysicalActivityObserver(),
            DietaryObserver(),
            ScreenTimeObserver(),
        ]

    @property
    def thresholds(self) -> ProfileThresholds:
        return self._thresholds

    @staticmethod
    def default_thresholds() -> ProfileThresholds:
        """Default thresholds taken from the application settings."""
        return ProfileThresholds(
            higher_activity_min_faf=settings.higher_activity_min_faf,
            higher_activity_max_tue=settings.higher_activity_max_tue,
            higher_activity_min_fcvc=settings.higher_activity_min_fcvc,
            lower_activity_max_faf=settings.lower_activity_max_faf,
            lower_activity_min_tue=settings.lower_activity_min_tue,
            lower_activity_include_favc=settings.lower_activity_include_favc,
        )

    def classify(self, faf: float, tue: float, fcvc: float, favc: str) -> tuple[str, str]:
        """Return (profile, rationale) for a single set of indicator values."""
        t = self._thresholds
        favc_norm = str(favc).strip().lower()

        if faf >= t.higher_activity_min_faf and tue <= t.higher_activity_max_tue and fcvc >= t.higher_activity_min_fcvc:
            rationale = (
                f"Physical activity frequency (FAF = {faf:.2f}) meets or exceeds {t.higher_activity_min_faf:.2f}, "
                f"screen time indicator (TUE = {tue:.2f}) is at or below {t.higher_activity_max_tue:.2f}, "
                f"and vegetable frequency (FCVC = {fcvc:.2f}) meets or exceeds {t.higher_activity_min_fcvc:.2f}."
            )
            return self.HIGHER, rationale

        sedentary_trigger = tue >= t.lower_activity_min_tue or (
            t.lower_activity_include_favc and favc_norm == "yes"
        )
        if faf <= t.lower_activity_max_faf and sedentary_trigger:
            trigger_parts = []
            if tue >= t.lower_activity_min_tue:
                trigger_parts.append(f"TUE ({tue:.2f}) >= {t.lower_activity_min_tue:.2f}")
            if t.lower_activity_include_favc and favc_norm == "yes":
                trigger_parts.append("frequent high-calorie food intake (FAVC = yes)")
            rationale = (
                f"Physical activity frequency (FAF = {faf:.2f}) is at or below {t.lower_activity_max_faf:.2f}, "
                f"combined with {' and '.join(trigger_parts)}."
            )
            return self.LOWER, rationale

        rationale = (
            f"Combined indicators (FAF = {faf:.2f}, TUE = {tue:.2f}, FCVC = {fcvc:.2f}, FAVC = {favc_norm}) "
            "reflect a combination of active and sedentary/caloric habits that falls between the Higher-activity "
            "and Lower-activity threshold rules."
        )
        return self.MIXED, rationale

    def classify_record(self, record) -> str:
        """Return only the profile name for an ``ObesityRecord`` (or any object with faf/tue/fcvc/favc)."""
        profile, _ = self.classify(record.faf, record.tue, record.fcvc, record.favc)
        return profile

    def analyze(self, payload: LifestyleAnalysisRequest) -> LifestyleAnalysisResponse:
        """Build the full descriptive response for a questionnaire submission."""
        # A submission may carry its own thresholds; otherwise use this profiler's thresholds.
        active = LifestyleProfiler(payload.thresholds) if payload.thresholds else self
        profile, rationale = active.classify(payload.faf, payload.tue, payload.fcvc, payload.favc)

        activity, diet, screen = (observer.observe(payload) for observer in self._observers)

        summary = (
            f"Based on the 7 UCI lifestyle dimensions, this submission aligns with a '{profile}'. "
            f"Activity is classified as {activity.level.lower()}, dietary habits reflect a {diet.level.lower()}, "
            f"and screen time falls in the {screen.level.lower()} band."
        )

        return LifestyleAnalysisResponse(
            profile=profile,
            profile_rationale=rationale,
            lifestyle_summary=summary,
            physical_activity_observations=activity,
            dietary_habit_observations=diet,
            screen_time_observations=screen,
            thresholds_used=active.thresholds,
            non_diagnostic_disclaimer=NON_DIAGNOSTIC_DISCLAIMER,
        )
