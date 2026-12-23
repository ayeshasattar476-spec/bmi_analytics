"""Abstract base class shared by every database-backed service (inheritance + abstraction)."""

from abc import ABC, abstractmethod

from sqlalchemy.orm import Session


class BaseService(ABC):
    """Base class for services that work with a database session.

    Subclasses receive the session through the constructor (dependency injection)
    and must describe themselves through ``service_name``.
    """

    def __init__(self, db: Session) -> None:
        self._db = db

    @property
    def db(self) -> Session:
        return self._db

    @property
    @abstractmethod
    def service_name(self) -> str:
        """Human readable name of the service."""

    def __repr__(self) -> str:
        return f"<{self.__class__.__name__} service={self.service_name!r}>"
