"""Counts how many records fall into each lifestyle profile."""

from typing import Iterable

from app.schemas import ProfileCount
from app.services.profiler import LifestyleProfiler


class ProfileTally:
    """Tallies profile counts for a group of records using a given profiler."""

    def __init__(self, records: Iterable, profiler: LifestyleProfiler) -> None:
        self._counts = {p: 0 for p in LifestyleProfiler.PROFILE_ORDER}
        self._total = 0
        for record in records:
            self._counts[profiler.classify_record(record)] += 1
            self._total += 1

    @property
    def total(self) -> int:
        return self._total

    def count(self, profile: str) -> int:
        return self._counts[profile]

    def percent(self, profile: str) -> float:
        return round((self._counts[profile] / self._total) * 100.0, 2) if self._total else 0.0

    def as_profile_counts(self) -> list[ProfileCount]:
        """Schema objects in the canonical profile order."""
        return [
            ProfileCount(profile=p, count=self._counts[p], percentage=self.percent(p))
            for p in LifestyleProfiler.PROFILE_ORDER
        ]
