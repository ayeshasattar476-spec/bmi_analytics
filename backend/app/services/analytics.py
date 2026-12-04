"""Reusable statistical calculation functions operating on real dataset records."""

from collections import defaultdict
import json
import math
from typing import Optional
from sqlalchemy.orm import Session

from app.models import DatasetImport, ObesityRecord
from app.schemas import (
    CaecBreakdown,
    CategoryProfileShift,
    CategoryStat,
    ColumnSchemaInfo,
    DashboardAnalyticsResponse,
    DatasetStatusResponse,
    ProfileCount,
    ProfileThresholds,
    ResearchInsightsResponse,
    ThresholdTestResponse,
)
from app.services.profiler import classify_lifestyle_profile, default_thresholds


CATEGORY_ORDER = [
    ("Insufficient_Weight", "Insufficient Weight"),
    ("Normal_Weight", "Normal Weight"),
    ("Overweight_Level_I", "Overweight Level I"),
    ("Overweight_Level_II", "Overweight Level II"),
    ("Obesity_Type_I", "Obesity Class I"),
    ("Obesity_Type_II", "Obesity Class II"),
    ("Obesity_Type_III", "Obesity Class III"),
]
CATEGORY_DISPLAY_MAP = dict(CATEGORY_ORDER)
PROFILE_ORDER = ["Higher-activity profile", "Mixed profile", "Lower-activity profile"]
CAEC_ORDER = ["no", "Sometimes", "Frequently", "Always"]


def _mean(values: list[float]) -> float:
    return sum(values) / len(values) if values else 0.0


def _std_dev(values: list[float]) -> float:
    if len(values) < 2:
        return 0.0
    mu = _mean(values)
    variance = sum((x - mu) ** 2 for x in values) / len(values)
    return math.sqrt(variance)


def get_active_dataset(db: Session) -> Optional[DatasetImport]:
    """Fetch the currently active imported dataset metadata."""
    return (
        db.query(DatasetImport)
        .filter(DatasetImport.is_active.is_(True))
        .order_by(DatasetImport.id.desc())
        .first()
    )


def get_dataset_status(db: Session) -> DatasetStatusResponse:
    """Return status and schema metadata for the active dataset."""
    dataset = get_active_dataset(db)
    if not dataset:
        return DatasetStatusResponse(loaded=False, row_count=0, columns=[])

    try:
        raw_schema = json.loads(dataset.schema_json or "[]")
        columns = [ColumnSchemaInfo(**item) for item in raw_schema]
    except Exception:
        columns = []

    return DatasetStatusResponse(
        loaded=True,
        dataset_id=dataset.id,
        filename=dataset.filename,
        source_type=dataset.source_type,
        row_count=dataset.row_count,
        imported_at=dataset.imported_at,
        columns=columns,
    )


def _compute_category_stats(
    records: list[ObesityRecord],
    total_denominator: int,
    thresholds: ProfileThresholds,
) -> list[CategoryStat]:
    """Compute per-category descriptive statistics and profile shares from actual records."""
    grouped: dict[str, list[ObesityRecord]] = defaultdict(list)
    for rec in records:
        grouped[rec.nobeyesdad].append(rec)

    stats: list[CategoryStat] = []
    for cat_key, display_name in CATEGORY_ORDER:
        cat_rows = grouped.get(cat_key, [])
        if not cat_rows:
            continue

        n = len(cat_rows)
        faf_vals = [r.faf for r in cat_rows]
        fcvc_vals = [r.fcvc for r in cat_rows]
        tue_vals = [r.tue for r in cat_rows]
        ch2o_vals = [r.ch2o for r in cat_rows]
        ncp_vals = [r.ncp for r in cat_rows]
        bmi_vals = [r.bmi for r in cat_rows]
        age_vals = [r.age for r in cat_rows]

        favc_yes = sum(1 for r in cat_rows if r.favc.lower() == "yes")
        caec_freq = sum(1 for r in cat_rows if r.caec in {"Frequently", "Always"})

        profile_counts = {p: 0 for p in PROFILE_ORDER}
        for r in cat_rows:
            prof, _ = classify_lifestyle_profile(
                faf=r.faf,
                tue=r.tue,
                fcvc=r.fcvc,
                favc=r.favc,
                thresholds=thresholds,
            )
            profile_counts[prof] += 1

        stats.append(
            CategoryStat(
                category=cat_key,
                display_name=display_name,
                count=n,
                percentage=round((n / total_denominator) * 100.0, 2) if total_denominator else 0.0,
                avg_bmi=round(_mean(bmi_vals), 2),
                avg_age=round(_mean(age_vals), 2),
                avg_faf=round(_mean(faf_vals), 3),
                std_faf=round(_std_dev(faf_vals), 3),
                avg_fcvc=round(_mean(fcvc_vals), 3),
                std_fcvc=round(_std_dev(fcvc_vals), 3),
                avg_tue=round(_mean(tue_vals), 3),
                std_tue=round(_std_dev(tue_vals), 3),
                avg_ch2o=round(_mean(ch2o_vals), 3),
                avg_ncp=round(_mean(ncp_vals), 3),
                favc_yes_pct=round((favc_yes / n) * 100.0, 2),
                caec_frequent_or_always_pct=round((caec_freq / n) * 100.0, 2),
                higher_activity_pct=round((profile_counts["Higher-activity profile"] / n) * 100.0, 2),
                mixed_profile_pct=round((profile_counts["Mixed profile"] / n) * 100.0, 2),
                lower_activity_pct=round((profile_counts["Lower-activity profile"] / n) * 100.0, 2),
            )
        )
    return stats


def _compute_profile_distribution(
    records: list[ObesityRecord],
    thresholds: ProfileThresholds,
) -> list[ProfileCount]:
    """Compute counts and percentages for the three descriptive lifestyle profiles."""
    counts = {p: 0 for p in PROFILE_ORDER}
    for r in records:
        prof, _ = classify_lifestyle_profile(
            faf=r.faf,
            tue=r.tue,
            fcvc=r.fcvc,
            favc=r.favc,
            thresholds=thresholds,
        )
        counts[prof] += 1

    total = len(records)
    return [
        ProfileCount(
            profile=p,
            count=counts[p],
            percentage=round((counts[p] / total) * 100.0, 2) if total else 0.0,
        )
        for p in PROFILE_ORDER
    ]


def compute_dashboard_analytics(
    db: Session,
    selected_category: str = "All",
    thresholds: Optional[ProfileThresholds] = None,
) -> DashboardAnalyticsResponse:
    """Calculate full dashboard metrics from actual persisted dataset rows."""
    t = thresholds or default_thresholds()
    dataset = get_active_dataset(db)

    if not dataset:
        return DashboardAnalyticsResponse(
            dataset_loaded=False,
            dataset_filename=None,
            source_type=None,
            selected_category="All",
            available_categories=[],
            total_records=0,
            filtered_records=0,
            avg_faf=0.0,
            avg_tue=0.0,
            favc_yes_percentage=0.0,
            avg_fcvc=0.0,
            avg_ch2o=0.0,
            avg_ncp=0.0,
            avg_bmi=0.0,
            category_distribution=[],
            profile_distribution=[],
            caec_distribution=[],
            thresholds_used=t,
        )

    all_records: list[ObesityRecord] = (
        db.query(ObesityRecord)
        .filter(ObesityRecord.dataset_id == dataset.id)
        .all()
    )
    total_records = len(all_records)
    available_categories = [
        cat for cat, _ in CATEGORY_ORDER if any(r.nobeyesdad == cat for r in all_records)
    ]

    normalized_category = selected_category if selected_category in available_categories else "All"
    filtered_records = (
        all_records
        if normalized_category == "All"
        else [r for r in all_records if r.nobeyesdad == normalized_category]
    )

    n = len(filtered_records)
    favc_yes = sum(1 for r in filtered_records if r.favc.lower() == "yes")

    caec_counts: dict[str, int] = defaultdict(int)
    for r in filtered_records:
        caec_counts[r.caec] += 1

    caec_distribution = [
        CaecBreakdown(
            level=lvl,
            count=caec_counts.get(lvl, 0),
            percentage=round((caec_counts.get(lvl, 0) / n) * 100.0, 2) if n else 0.0,
        )
        for lvl in CAEC_ORDER
    ]

    # Category chart always shows full category comparison across all categories when "All" is selected,
    # or highlights the selected category cleanly. Returning all categories for category comparison
    # while KPIs & profile/CAEC charts reflect the filtered subset is super clear; let's compute
    # category_distribution across all_records so category-comparison charts remain meaningful even when filtered.
    category_distribution = _compute_category_stats(all_records, total_records, t)
    profile_distribution = _compute_profile_distribution(filtered_records, t)

    return DashboardAnalyticsResponse(
        dataset_loaded=True,
        dataset_filename=dataset.filename,
        source_type=dataset.source_type,
        selected_category=normalized_category,
        available_categories=available_categories,
        total_records=total_records,
        filtered_records=n,
        avg_faf=round(_mean([r.faf for r in filtered_records]), 3),
        avg_tue=round(_mean([r.tue for r in filtered_records]), 3),
        favc_yes_percentage=round((favc_yes / n) * 100.0, 2) if n else 0.0,
        avg_fcvc=round(_mean([r.fcvc for r in filtered_records]), 3),
        avg_ch2o=round(_mean([r.ch2o for r in filtered_records]), 3),
        avg_ncp=round(_mean([r.ncp for r in filtered_records]), 3),
        avg_bmi=round(_mean([r.bmi for r in filtered_records]), 2),
        category_distribution=category_distribution,
        profile_distribution=profile_distribution,
        caec_distribution=caec_distribution,
        thresholds_used=t,
    )


def run_threshold_test(
    db: Session,
    custom_thresholds: ProfileThresholds,
    selected_category: str = "All",
) -> ThresholdTestResponse:
    """Evaluate how adjusting profile thresholds shifts profile distribution across real records."""
    dataset = get_active_dataset(db)
    baseline_t = default_thresholds()

    if not dataset:
        return ThresholdTestResponse(
            total_evaluated=0,
            selected_category="All",
            thresholds_used=custom_thresholds,
            overall_profiles=[],
            category_breakdown=[],
            baseline_profiles=[],
        )

    all_records: list[ObesityRecord] = (
        db.query(ObesityRecord)
        .filter(ObesityRecord.dataset_id == dataset.id)
        .all()
    )

    records = (
        all_records
        if selected_category == "All"
        else [r for r in all_records if r.nobeyesdad == selected_category]
    )

    overall_profiles = _compute_profile_distribution(records, custom_thresholds)
    baseline_profiles = _compute_profile_distribution(records, baseline_t)

    grouped: dict[str, list[ObesityRecord]] = defaultdict(list)
    for r in records:
        grouped[r.nobeyesdad].append(r)

    breakdown: list[CategoryProfileShift] = []
    for cat_key, display_name in CATEGORY_ORDER:
        cat_rows = grouped.get(cat_key, [])
        if not cat_rows:
            continue
        counts = {p: 0 for p in PROFILE_ORDER}
        for r in cat_rows:
            prof, _ = classify_lifestyle_profile(
                faf=r.faf,
                tue=r.tue,
                fcvc=r.fcvc,
                favc=r.favc,
                thresholds=custom_thresholds,
            )
            counts[prof] += 1
        total_cat = len(cat_rows)
        breakdown.append(
            CategoryProfileShift(
                category=cat_key,
                display_name=display_name,
                total=total_cat,
                higher_activity_count=counts["Higher-activity profile"],
                higher_activity_pct=round((counts["Higher-activity profile"] / total_cat) * 100.0, 2),
                mixed_count=counts["Mixed profile"],
                mixed_pct=round((counts["Mixed profile"] / total_cat) * 100.0, 2),
                lower_activity_count=counts["Lower-activity profile"],
                lower_activity_pct=round((counts["Lower-activity profile"] / total_cat) * 100.0, 2),
            )
        )

    return ThresholdTestResponse(
        total_evaluated=len(records),
        selected_category=selected_category,
        thresholds_used=custom_thresholds,
        overall_profiles=overall_profiles,
        category_breakdown=breakdown,
        baseline_profiles=baseline_profiles,
    )


def compute_research_insights(db: Session) -> ResearchInsightsResponse:
    """Compute empirical summaries supporting the 5 project research experiments."""
    t = default_thresholds()
    dataset = get_active_dataset(db)

    if not dataset:
        return ResearchInsightsResponse(
            dataset_loaded=False,
            total_records=0,
            category_analysis=[],
            variation_summary={},
            profile_summary=[],
            comparison_highlights={},
            default_thresholds=t,
        )

    all_records: list[ObesityRecord] = (
        db.query(ObesityRecord)
        .filter(ObesityRecord.dataset_id == dataset.id)
        .all()
    )
    total = len(all_records)
    cat_stats = _compute_category_stats(all_records, total, t)
    prof_stats = _compute_profile_distribution(all_records, t)

    highest_faf_cat = max(cat_stats, key=lambda c: c.avg_faf)
    lowest_faf_cat = min(cat_stats, key=lambda c: c.avg_faf)
    highest_tue_cat = max(cat_stats, key=lambda c: c.avg_tue)
    lowest_tue_cat = min(cat_stats, key=lambda c: c.avg_tue)
    highest_fcvc_cat = max(cat_stats, key=lambda c: c.avg_fcvc)
    highest_favc_cat = max(cat_stats, key=lambda c: c.favc_yes_pct)
    most_varied_faf_cat = max(cat_stats, key=lambda c: c.std_faf)

    variation_summary = {
        "overall_faf_mean": round(_mean([r.faf for r in all_records]), 3),
        "overall_faf_std": round(_std_dev([r.faf for r in all_records]), 3),
        "overall_fcvc_mean": round(_mean([r.fcvc for r in all_records]), 3),
        "overall_fcvc_std": round(_std_dev([r.fcvc for r in all_records]), 3),
        "overall_tue_mean": round(_mean([r.tue for r in all_records]), 3),
        "overall_tue_std": round(_std_dev([r.tue for r in all_records]), 3),
        "most_varied_faf_category": most_varied_faf_cat.display_name,
        "most_varied_faf_std": most_varied_faf_cat.std_faf,
    }

    comparison_highlights = {
        "highest_activity_category": highest_faf_cat.display_name,
        "highest_activity_avg_faf": highest_faf_cat.avg_faf,
        "lowest_activity_category": lowest_faf_cat.display_name,
        "lowest_activity_avg_faf": lowest_faf_cat.avg_faf,
        "highest_screen_time_category": highest_tue_cat.display_name,
        "highest_screen_time_avg_tue": highest_tue_cat.avg_tue,
        "lowest_screen_time_category": lowest_tue_cat.display_name,
        "lowest_screen_time_avg_tue": lowest_tue_cat.avg_tue,
        "highest_vegetable_category": highest_fcvc_cat.display_name,
        "highest_vegetable_avg_fcvc": highest_fcvc_cat.avg_fcvc,
        "highest_favc_category": highest_favc_cat.display_name,
        "highest_favc_pct": highest_favc_cat.favc_yes_pct,
    }

    return ResearchInsightsResponse(
        dataset_loaded=True,
        total_records=total,
        category_analysis=cat_stats,
        variation_summary=variation_summary,
        profile_summary=prof_stats,
        comparison_highlights=comparison_highlights,
        default_thresholds=t,
    )
