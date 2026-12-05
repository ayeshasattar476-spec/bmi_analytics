"""Obesity category value object and the registry that knows their order and display names."""

from dataclasses import dataclass
from typing import Iterator, Optional


@dataclass(frozen=True)
class ObesityCategory:
    """One obesity category of the UCI dataset (key stored in the data + label shown to users)."""

    key: str
    display_name: str

    def __str__(self) -> str:
        return self.display_name


class CategoryRegistry:
    """Ordered collection of all known ``ObesityCategory`` objects."""

    ALL_KEY = "All"

    def __init__(self) -> None:
        self._categories = [
            ObesityCategory("Insufficient_Weight", "Insufficient Weight"),
            ObesityCategory("Normal_Weight", "Normal Weight"),
            ObesityCategory("Overweight_Level_I", "Overweight Level I"),
            ObesityCategory("Overweight_Level_II", "Overweight Level II"),
            ObesityCategory("Obesity_Type_I", "Obesity Class I"),
            ObesityCategory("Obesity_Type_II", "Obesity Class II"),
            ObesityCategory("Obesity_Type_III", "Obesity Class III"),
        ]

    def __iter__(self) -> Iterator[ObesityCategory]:
        return iter(self._categories)

    def __len__(self) -> int:
        return len(self._categories)

    @property
    def keys(self) -> set[str]:
        return {c.key for c in self._categories}

    def get(self, key: str) -> Optional[ObesityCategory]:
        return next((c for c in self._categories if c.key == key), None)

    def available_in(self, present_keys: set[str]) -> list[str]:
        """Category keys (in canonical order) that exist in the given set."""
        return [c.key for c in self._categories if c.key in present_keys]


CATEGORIES = CategoryRegistry()
