"""Rule-based descriptive lifestyle profile classifier and behavioral observer."""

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


def default_thresholds() -> ProfileThresholds:
    """Return the default configurable thresholds from application settings."""
    return ProfileThresholds(
        higher_activity_min_faf=settings.higher_activity_min_faf,
        higher_activity_max_tue=settings.higher_activity_max_tue,
        higher_activity_min_fcvc=settings.higher_activity_min_fcvc,
        lower_activity_max_faf=settings.lower_activity_max_faf,
        lower_activity_min_tue=settings.lower_activity_min_tue,
        lower_activity_include_favc=settings.lower_activity_include_favc,
    )


def classify_lifestyle_profile(
    faf: float,
    tue: float,
    fcvc: float,
    favc: str,
    thresholds: Optional[ProfileThresholds] = None,
) -> tuple[str, str]:
    """Classify a single record or questionnaire submission into one of three descriptive profiles.

    Rule logic (configurable via ProfileThresholds):
    1. Higher-activity profile:
       FAF >= higher_activity_min_faf AND TUE <= higher_activity_max_tue AND FCVC >= higher_activity_min_fcvc
    2. Lower-activity profile:
       FAF <= lower_activity_max_faf AND (TUE >= lower_activity_min_tue OR (lower_activity_include_favc and FAVC == 'yes'))
    3. Mixed profile:
       All intermediate or contrasting combinations that do not meet either extreme rule.
    """
    t = thresholds or default_thresholds()
    favc_norm = str(favc).strip().lower()

    if (
        faf >= t.higher_activity_min_faf
        and tue <= t.higher_activity_max_tue
        and fcvc >= t.higher_activity_min_fcvc
    ):
        rationale = (
            f"Physical activity frequency (FAF = {faf:.2f}) meets or exceeds {t.higher_activity_min_faf:.2f}, "
            f"screen time indicator (TUE = {tue:.2f}) is at or below {t.higher_activity_max_tue:.2f}, "
            f"and vegetable frequency (FCVC = {fcvc:.2f}) meets or exceeds {t.higher_activity_min_fcvc:.2f}."
        )
        return "Higher-activity profile", rationale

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
        return "Lower-activity profile", rationale

    rationale = (
        f"Combined indicators (FAF = {faf:.2f}, TUE = {tue:.2f}, FCVC = {fcvc:.2f}, FAVC = {favc_norm}) "
        "reflect a combination of active and sedentary/caloric habits that falls between the Higher-activity "
        "and Lower-activity threshold rules."
    )
    return "Mixed profile", rationale


def analyze_lifestyle_submission(payload: LifestyleAnalysisRequest) -> LifestyleAnalysisResponse:
    """Generate structured descriptive observations and profile output for questionnaire input."""
    t = payload.thresholds or default_thresholds()
    profile, rationale = classify_lifestyle_profile(
        faf=payload.faf,
        tue=payload.tue,
        fcvc=payload.fcvc,
        favc=payload.favc,
        thresholds=t,
    )

    # Physical activity observation (FAF: 0-3)
    if payload.faf >= 2.0:
        pa_level = "Frequent"
        pa_summary = (
            f"Reported physical activity frequency (FAF = {payload.faf:.1f}/3.0) indicates regular weekly movement "
            "(roughly 2 to 5 days per week)."
        )
    elif payload.faf >= 1.0:
        pa_level = "Moderate"
        pa_summary = (
            f"Reported physical activity frequency (FAF = {payload.faf:.1f}/3.0) indicates intermittent weekly "
            "exercise (roughly 1 to 2 days per week)."
        )
    else:
        pa_level = "Low"
        pa_summary = (
            f"Reported physical activity frequency (FAF = {payload.faf:.1f}/3.0) reflects minimal structured "
            "weekly physical activity."
        )

    # Dietary habit observation (FAVC, FCVC, CAEC, CH2O, NCP)
    diet_notes = []
    if payload.favc == "yes":
        diet_notes.append("frequent high-caloric food consumption (FAVC = yes)")
    else:
        diet_notes.append("limited high-caloric food consumption (FAVC = no)")

    if payload.fcvc >= 2.5:
        diet_notes.append(f"consistent vegetable intake (FCVC = {payload.fcvc:.1f}/3.0)")
    elif payload.fcvc >= 1.75:
        diet_notes.append(f"moderate vegetable intake (FCVC = {payload.fcvc:.1f}/3.0)")
    else:
        diet_notes.append(f"infrequent vegetable intake (FCVC = {payload.fcvc:.1f}/3.0)")

    diet_notes.append(f"snacking between meals reported as '{payload.caec}'")
    diet_notes.append(f"water intake indicator CH2O = {payload.ch2o:.1f}/3.0")
    diet_notes.append(f"{payload.ncp:.1f} main meals per day (NCP)")

    if payload.favc == "no" and payload.fcvc >= 2.0 and payload.ch2o >= 2.0:
        diet_level = "Nutrient-Balanced Pattern"
    elif payload.favc == "yes" and (payload.fcvc < 2.0 or payload.caec in ("Frequently", "Always")):
        diet_level = "Calorie-Dense / Frequent Snacking Pattern"
    else:
        diet_level = "Mixed Dietary Pattern"

    diet_summary = "Dietary responses show " + ", ".join(diet_notes) + "."

    # Screen-time observation (TUE: 0-2)
    if payload.tue <= 0.5:
        st_level = "Low Screen Exposure"
        st_summary = (
            f"Technology usage indicator (TUE = {payload.tue:.1f}/2.0) reflects lower daily recreational/device "
            "screen exposure (approximately 0–2 hours)."
        )
    elif payload.tue <= 1.25:
        st_level = "Moderate Screen Exposure"
        st_summary = (
            f"Technology usage indicator (TUE = {payload.tue:.1f}/2.0) reflects moderate daily device usage "
            "(approximately 3–5 hours)."
        )
    else:
        st_level = "High Screen Exposure"
        st_summary = (
            f"Technology usage indicator (TUE = {payload.tue:.1f}/2.0) reflects extended daily device usage "
            "(above 5 hours)."
        )

    lifestyle_summary = (
        f"Based on the 7 UCI lifestyle dimensions, this submission aligns with a '{profile}'. "
        f"Activity is classified as {pa_level.lower()}, dietary habits reflect a {diet_level.lower()}, "
        f"and screen time falls in the {st_level.lower()} band."
    )

    return LifestyleAnalysisResponse(
        profile=profile,
        profile_rationale=rationale,
        lifestyle_summary=lifestyle_summary,
        physical_activity_observations=LifestyleObservation(
            domain="Physical Activity (FAF)",
            level=pa_level,
            summary=pa_summary,
        ),
        dietary_habit_observations=LifestyleObservation(
            domain="Dietary & Hydration Habits (FAVC, FCVC, CAEC, CH2O, NCP)",
            level=diet_level,
            summary=diet_summary,
        ),
        screen_time_observations=LifestyleObservation(
            domain="Technology & Screen Time (TUE)",
            level=st_level,
            summary=st_summary,
        ),
        thresholds_used=t,
        non_diagnostic_disclaimer=NON_DIAGNOSTIC_DISCLAIMER,
    )
