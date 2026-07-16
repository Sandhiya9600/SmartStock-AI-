# =============================================================================
# Smart Stock Decision System — FastAPI Application Entry Point
# =============================================================================
# Run with:   uvicorn app.main:app --reload --port 8000
# Swagger UI: http://localhost:8000/docs
# =============================================================================

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db
from app.routes import auth, stocks, analysis, portfolio, alerts, backtest, assistant
from app.services.scheduler import start_scheduler, stop_scheduler

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)
logger = logging.getLogger("smartstock")


# ---------------------------------------------------------------------------
# Lifespan: startup + shutdown events
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    FastAPI lifespan context manager.
    Code before 'yield' runs on startup, after 'yield' on shutdown.
    """
    logger.info("=" * 60)
    logger.info("  Smart Stock Decision System — Starting Up")
    logger.info("=" * 60)

    # 1. Create all database tables
    logger.info("Initializing database tables...")
    init_db()

    # 2. Download initial stock data if the DB is empty
    from app.database import SessionLocal
    from app.models.stock import StockPrice
    from app.services.data_collector import download_all_stocks

    db = SessionLocal()
    try:
        # Seed guest user if not exists
        from app.models.user import User
        from app.services.auth import hash_password
        guest = db.query(User).filter(User.email == "guest@example.com").first()
        if not guest:
            logger.info("Creating default guest user account...")
            guest_user = User(
                email="guest@example.com",
                hashed_password=hash_password("guest123"),
                name="Guest Investor"
            )
            db.add(guest_user)
            db.commit()
            logger.info("Default guest user account created successfully.")

        count = db.query(StockPrice).count()
        if count < 100:  # Fewer than 100 rows means fresh install
            logger.info("Database is empty — downloading initial stock data (this may take ~60s)...")
            results = download_all_stocks(db, period="1y")
            success = sum(1 for r in results if r.get("success"))
            logger.info("Initial download complete: %d/%d stocks loaded.", success, len(results))
        else:
            logger.info("Database has %d price records. Skipping initial download.", count)
    finally:
        db.close()

    # 3. Start background scheduler (daily refresh + alert checking)
    start_scheduler()
    logger.info("Application startup complete. API ready at http://localhost:8000")

    yield  # Application runs here

    # Shutdown
    logger.info("Shutting down Smart Stock Decision System...")
    stop_scheduler()


# ---------------------------------------------------------------------------
# FastAPI App
# ---------------------------------------------------------------------------

app = FastAPI(
    title="Smart Stock Decision System API",
    description=(
        "AI-powered stock analysis platform for Indian NSE stocks. "
        "Provides BUY/SELL/HOLD recommendations with plain-English explanations, "
        "technical indicators, sentiment analysis, and bilingual support."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)


# ---------------------------------------------------------------------------
# CORS Middleware — allow React frontend on localhost:5173
# ---------------------------------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",   # Vite dev server
        "http://localhost:3000",   # Alternative React port
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Include Routers
# ---------------------------------------------------------------------------

app.include_router(auth.router,       prefix="/api")
app.include_router(stocks.router,     prefix="/api")
app.include_router(analysis.router,   prefix="/api")
app.include_router(portfolio.router,  prefix="/api")
app.include_router(alerts.router,     prefix="/api")
app.include_router(backtest.router,   prefix="/api")
app.include_router(assistant.router,  prefix="/api")


# ---------------------------------------------------------------------------
# Root health-check endpoint
# ---------------------------------------------------------------------------

@app.get("/", tags=["Health"])
def root():
    """Health check endpoint."""
    return {
        "status": "ok",
        "message": "Smart Stock Decision System API is running.",
        "docs": "/docs",
    }


@app.get("/api/health", tags=["Health"])
def health():
    """Detailed health check."""
    return {"status": "healthy", "version": "1.0.0"}
