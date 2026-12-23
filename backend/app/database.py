"""Database engine and session management (OOP version) compatible with SQLite and MySQL."""

from typing import Iterator

from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings


class Base(DeclarativeBase):
    """Declarative base class for all ORM models."""


class DatabaseManager:
    """Owns the SQLAlchemy engine and hands out sessions.

    Encapsulates everything related to the database connection so the rest of
    the application only talks to this object.
    """

    def __init__(self, database_url: str) -> None:
        self._database_url = database_url
        self._engine: Engine = self._build_engine(database_url)
        self._session_factory = sessionmaker(
            autocommit=False, autoflush=False, bind=self._engine, future=True
        )

    @property
    def engine(self) -> Engine:
        return self._engine

    @property
    def is_sqlite(self) -> bool:
        return self._database_url.startswith("sqlite")

    @staticmethod
    def _build_engine(database_url: str) -> Engine:
        """Create an engine configured appropriately for SQLite or MySQL."""
        if database_url.startswith("sqlite"):
            return create_engine(
                database_url,
                connect_args={"check_same_thread": False},
                future=True,
            )
        return create_engine(
            database_url,
            pool_pre_ping=True,
            pool_recycle=3600,
            future=True,
        )

    def create_tables(self) -> None:
        """Create all ORM tables if they do not exist yet."""
        Base.metadata.create_all(bind=self._engine)

    def new_session(self) -> Session:
        """Open a brand-new session (caller must close it)."""
        return self._session_factory()

    def get_session(self) -> Iterator[Session]:
        """FastAPI dependency: yield a session and always close it."""
        session = self.new_session()
        try:
            yield session
        finally:
            session.close()


db_manager = DatabaseManager(settings.database_url)

# Backwards-compatible names used by tests and older imports.
engine = db_manager.engine
SessionLocal = db_manager.new_session


def get_db() -> Iterator[Session]:
    """FastAPI dependency yielding a database session."""
    yield from db_manager.get_session()
