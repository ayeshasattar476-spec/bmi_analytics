"""Statistical calculations over persisted dataset rows (object-oriented)."""

import json
import math
from collections import defaultdict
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
from app.services.base import BaseService
from app.services.categories import CATEGORIES
from app.services.profile_tally import ProfileTally
from app.services.profiler import LifestyleProfiler


class Statistics:
    """Small collection of pure statistical helpers."""

    @staticmethod
    def mean(values: list[float]) -> float:
        return sum(values) / len(values) if values else 0.0

    @classmethod
    def std_dev(cls, values: list[float]) -> float:
        """Population standard deviation (0.0 when fewer than 2 values)."""
        if len(values) < 2:
            return 0.0
        mu = cls.mean(values)
        return math.sqrt(sum((x - mu) ** 2 for x in values) / len(values))

    @staticmethod
    def percent(part: int, whole: int) -> float:
        return round((part / whole) * 100.0, 2) if whole else 0.0


class DatasetRepository(BaseService):
    """Reads dataset metadata and records from the database."""

    @property
    def service_name(self) -> str:
        return "Dataset Repository"

    def get_active_dataset(self) -> Optional[DatasetImport]:
        return (
            self.db.query(DatasetImport)
            .filter(DatasetImport.is_active.is_(True))
            .order_by(DatasetImport.id.desc())
            .first()
        )

    def has_any_dataset(self) -> bool:
        """True if any dataset was ever imported (active or cleared)."""
        return self.db.query(DatasetImport.id).first() is not None

    def get_records(self, dataset: DatasetImport) -> list[ObesityRecord]:
        return self.db.query(ObesityRecord).filter(ObesityRecord.dataset_id == dataset.id).all()

    def deactivate_all(self) -> None:
        self.db.query(DatasetImport).update({DatasetImport.is_active: False})
        self.db.commit()

    def status(self) -> DatasetStatusResponse:
        """Status and schema metadata of the active dataset."""
        dataset = self.get_active_dataset()
        if not dataset:
            return DatasetStatusResponse(loaded=False, row_count=0, columns=[])

        try:
            columns = [ColumnSchemaInfo(**item) for item in json.loads(dataset.schema_json or "[]")]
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


class AnalyticsEngine(BaseService):
    """Computes dashboard metrics, threshold experiments and research insights."""

    CAEC_ORDER = ["no", "Sometimes", "Frequently", "Always"]

    def __init__(self, db: Session) -> None:
        super().__init__(db)
        self._repository = DatasetRepository(db)

    @property
    def service_name(self) -> str:
        return "Analytics Engine"

    # ---- internal helpers --------------------------------------------------
    def _group_by_category(self, records: list[ObesityRecord]) -> dict[str, list[ObesityRecord]]:
        grouped: dict[str, list[ObesityRecord]] = defaultdict(list)
        for rec in records:
            grouped[rec.nobeyesdad].append(rec)
        return grouped

    def _category_stats(
        self, records: list[ObesityRecord], total_denominator: int, profiler: LifestyleProfiler
    ) -> list[CategoryStat]:
        grouped = self._group_by_category(records)
        mean, std, pct = Statistics.mean, Statistics.std_dev, Statistics.percent

        stats: list[CategoryStat] = []
        for category in CATEGORIES:
            cat_key, display_name = category.key, category.display_name
            rows = grouped.get(cat_key, [])
            if not rows:
                continue

            n = len(rows)
            faf = [r.faf for r in rows]
            fcvc = [r.fcvc for r in rows]
            tue = [r.tue for r in rows]
            tally = ProfileTally(rows, profiler)

            stats.append(
                CategoryStat(
                    category=cat_key,
                    display_name=display_name,
                    count=n,
                    percentage=pct(n, total_denominator),
                    avg_bmi=round(mean([r.bmi for r in rows]), 2),
                    avg_age=round(mean([r.age for r in rows]), 2),
                    avg_faf=round(mean(faf), 3),
                    std_faf=round(std(faf), 3),
                    avg_fcvc=round(mean(fcvc), 3),
                    std_fcvc=round(std(fcvc), 3),
                    avg_tue=round(mean(tue), 3),
                    std_tue=round(std(tue), 3),
                    avg_ch2o=round(mean([r.ch2o for r in rows]), 3),
                    avg_ncp=round(mean([r.ncp for r in rows]), 3),
                    favc_yes_pct=pct(sum(1 for r in rows if r.eats_high_calorie_food), n),
                    caec_frequent_or_always_pct=pct(sum(1 for r in rows if r.snacks_frequently), n),
                    higher_activity_pct=tally.percent(LifestyleProfiler.HIGHER),
                    mixed_profile_pct=tally.percent(LifestyleProfiler.MIXED),
                    lower_activity_pct=tally.percent(LifestyleProfiler.LOWER),
                )
            )
        return stats

    def _profile_distribution(
        self, records: list[ObesityRecord], profiler: LifestyleProfiler
    ) -> list[ProfileCount]:
        return ProfileTally(records, profiler).as_profile_counts()

    # ---- public API --------------------------------------------------------
    def dashboard(
        self, selected_category: str = "All", thresholds: Optional[ProfileThresholds] = None
    ) -> DashboardAnalyticsResponse:
        """Full dashboard metrics, optionally filtered to one obesity category."""
        profiler = LifestyleProfiler(thresholds)
        dataset = self._repository.get_active_dataset()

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
                thresholds_used=profiler.thresholds,
            )

        all_records = self._repository.get_records(dataset)
        total_records = len(all_records)
        present = {r.nobeyesdad for r in all_records}
        available = CATEGORIES.available_in(present)

        category = selected_category if selected_category in available else "All"
        filtered = all_records if category == "All" else [r for r in all_records if r.nobeyesdad == category]
        n = len(filtered)
        mean = Statistics.mean

        caec_counts: dict[str, int] = defaultdict(int)
        for r in filtered:
            caec_counts[r.caec] += 1
        caec_distribution = [
            CaecBreakdown(
                level=lvl,
                count=caec_counts.get(lvl, 0),
                percentage=Statistics.percent(caec_counts.get(lvl, 0), n),
            )
            for lvl in self.CAEC_ORDER
        ]

        return DashboardAnalyticsResponse(
            dataset_loaded=True,
            dataset_filename=dataset.filename,
            source_type=dataset.source_type,
            selected_category=category,
            available_categories=available,
            total_records=total_records,
            filtered_records=n,
            avg_faf=round(mean([r.faf for r in filtered]), 3),
            avg_tue=round(mean([r.tue for r in filtered]), 3),
            favc_yes_percentage=Statistics.percent(sum(1 for r in filtered if r.eats_high_calorie_food), n),
            avg_fcvc=round(mean([r.fcvc for r in filtered]), 3),
            avg_ch2o=round(mean([r.ch2o for r in filtered]), 3),
            avg_ncp=round(mean([r.ncp for r in filtered]), 3),
            avg_bmi=round(mean([r.bmi for r in filtered]), 2),
            # Category comparison always covers every category so the charts stay meaningful when filtered.
            category_distribution=self._category_stats(all_records, total_records, profiler),
            profile_distribution=self._profile_distribution(filtered, profiler),
            caec_distribution=caec_distribution,
            thresholds_used=profiler.thresholds,
        )

    def threshold_test(
        self, custom_thresholds: ProfileThresholds, selected_category: str = "All"
    ) -> ThresholdTestResponse:
        """Re-classify real records with custom thresholds (Experiment 5)."""
        dataset = self._repository.get_active_dataset()
        if not dataset:
            return ThresholdTestResponse(
                total_evaluated=0,
                selected_category="All",
                thresholds_used=custom_thresholds,
                overall_profiles=[],
                category_breakdown=[],
                baseline_profiles=[],
            )

        custom_profiler = LifestyleProfiler(custom_thresholds)
        baseline_profiler = LifestyleProfiler()

        all_records = self._repository.get_records(dataset)
        records = (
            all_records
            if selected_category == "All"
            else [r for r in all_records if r.nobeyesdad == selected_category]
        )

        grouped = self._group_by_category(records)
        breakdown: list[CategoryProfileShift] = []
        for category in CATEGORIES:
            cat_key, display_name = category.key, category.display_name
            rows = grouped.get(cat_key, [])
            if not rows:
                continue
            tally = ProfileTally(rows, custom_profiler)
            total = tally.total
            breakdown.append(
                CategoryProfileShift(
                    category=cat_key,
                    display_name=display_name,
                    total=total,
                    higher_activity_count=tally.count(LifestyleProfiler.HIGHER),
                    higher_activity_pct=tally.percent(LifestyleProfiler.HIGHER),
                    mixed_count=tally.count(LifestyleProfiler.MIXED),
                    mixed_pct=tally.percent(LifestyleProfiler.MIXED),
                    lower_activity_count=tally.count(LifestyleProfiler.LOWER),
                    lower_activity_pct=tally.percent(LifestyleProfiler.LOWER),
                )
            )

        return ThresholdTestResponse(
            total_evaluated=len(records),
            selected_category=selected_category,
            thresholds_used=custom_thresholds,
            overall_profiles=self._profile_distribution(records, custom_profiler),
            category_breakdown=breakdown,
            baseline_profiles=self._profile_distribution(records, baseline_profiler),
        )

    def research_insights(self) -> ResearchInsightsResponse:
        """Empirical summaries supporting the 5 research experiments."""
        profiler = LifestyleProfiler()
        defaults = profiler.thresholds
        dataset = self._repository.get_active_dataset()

        if not dataset:
            return ResearchInsightsResponse(
                dataset_loaded=False,
                total_records=0,
                category_analysis=[],
                variation_summary={},
                profile_summary=[],
                comparison_highlights={},
                default_thresholds=defaults,
            )

        records = self._repository.get_records(dataset)
        total = len(records)
        cats = self._category_stats(records, total, profiler)
        mean, std = Statistics.mean, Statistics.std_dev

        top_faf = max(cats, key=lambda c: c.avg_faf)
        low_faf = min(cats, key=lambda c: c.avg_faf)
        top_tue = max(cats, key=lambda c: c.avg_tue)
        low_tue = min(cats, key=lambda c: c.avg_tue)
        top_fcvc = max(cats, key=lambda c: c.avg_fcvc)
        top_favc = max(cats, key=lambda c: c.favc_yes_pct)
        most_varied = max(cats, key=lambda c: c.std_faf)

        faf = [r.faf for r in records]
        fcvc = [r.fcvc for r in records]
        tue = [r.tue for r in records]

        variation_summary = {
            "overall_faf_mean": round(mean(faf), 3),
            "overall_faf_std": round(std(faf), 3),
            "overall_fcvc_mean": round(mean(fcvc), 3),
            "overall_fcvc_std": round(std(fcvc), 3),
            "overall_tue_mean": round(mean(tue), 3),
            "overall_tue_std": round(std(tue), 3),
            "most_varied_faf_category": most_varied.display_name,
            "most_varied_faf_std": most_varied.std_faf,
        }
        comparison_highlights = {
            "highest_activity_category": top_faf.display_name,
            "highest_activity_avg_faf": top_faf.avg_faf,
            "lowest_activity_category": low_faf.display_name,
            "lowest_activity_avg_faf": low_faf.avg_faf,
            "highest_screen_time_category": top_tue.display_name,
            "highest_screen_time_avg_tue": top_tue.avg_tue,
            "lowest_screen_time_category": low_tue.display_name,
            "lowest_screen_time_avg_tue": low_tue.avg_tue,
            "highest_vegetable_category": top_fcvc.display_name,
            "highest_vegetable_avg_fcvc": top_fcvc.avg_fcvc,
            "highest_favc_category": top_favc.display_name,
            "highest_favc_pct": top_favc.favc_yes_pct,
        }

        return ResearchInsightsResponse(
            dataset_loaded=True,
            total_records=total,
            category_analysis=cats,
            variation_summary=variation_summary,
            profile_summary=self._profile_distribution(records, profiler),
            comparison_highlights=comparison_highlights,
            default_thresholds=defaults,
        )
