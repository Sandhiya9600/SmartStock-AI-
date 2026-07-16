# =============================================================================
# Smart Stock Decision System — SQLAlchemy Database Setup
# =============================================================================
# Configures the SQLAlchemy engine, session factory, and base model.
# Uses SQLite for development; swap DATABASE_URL to PostgreSQL for production.
# =============================================================================

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from app.config import settings, DATA_DIR

# ---------------------------------------------------------------------------
# Resolve database URL
# ---------------------------------------------------------------------------
# For SQLite, ensure the data directory exists and fix the path
database_url = settings.DATABASE_URL
if database_url.startswith("sqlite:///./"):
    # Convert relative path to absolute
    db_path = DATA_DIR / "smartstock.db"
    database_url = f"sqlite:///{db_path}"

# SQLite requires check_same_thread=False for FastAPI's async usage
connect_args = {}
if "sqlite" in database_url:
    connect_args["check_same_thread"] = False

# ---------------------------------------------------------------------------
# Engine & Session
# ---------------------------------------------------------------------------
engine = create_engine(
    database_url,
    connect_args=connect_args,
    echo=False,  # Set True to log SQL queries during development
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


# ---------------------------------------------------------------------------
# Declarative Base
# ---------------------------------------------------------------------------
class Base(DeclarativeBase):
    """Base class for all SQLAlchemy ORM models."""
    pass


# ---------------------------------------------------------------------------
# Dependency for FastAPI route injection
# ---------------------------------------------------------------------------
def get_db():
    """
    FastAPI dependency that yields a database session.
    Ensures the session is properly closed after each request.
    
    Usage in routes:
        @router.get("/example")
        def example(db: Session = Depends(get_db)):
            ...
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """Create all tables defined by ORM models."""
    Base.metadata.create_all(bind=engine)
