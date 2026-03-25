from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

from app.config import settings

_db_url = "sqlite:///./data/dev_app.db" if settings.use_sqlite_dev else settings.database_url
_connect_args = {"check_same_thread": False} if settings.use_sqlite_dev else {}
if settings.use_sqlite_dev:
    Path("./data").mkdir(parents=True, exist_ok=True)

engine = create_engine(
    _db_url,
    pool_pre_ping=not settings.use_sqlite_dev,
    pool_recycle=3600,
    connect_args=_connect_args,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
