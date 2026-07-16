# =============================================================================
# Background Scheduler Service — APScheduler
# =============================================================================
# Runs periodic jobs:
#   1. Daily stock data refresh (every day at 6:30 AM IST market open)
#   2. Price alert checking (every 30 minutes during market hours)
# =============================================================================

import logging
from datetime import datetime, timezone

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from apscheduler.triggers.interval import IntervalTrigger

from app.database import SessionLocal

logger = logging.getLogger("smartstock.scheduler")

# Singleton scheduler instance
_scheduler: BackgroundScheduler = None


def start_scheduler():
    """Initialize and start the APScheduler background scheduler."""
    global _scheduler

    if _scheduler and _scheduler.running:
        logger.info("Scheduler already running.")
        return

    _scheduler = BackgroundScheduler(timezone="Asia/Kolkata")

    # Job 1: Refresh all stock data daily at 6:30 AM IST
    _scheduler.add_job(
        func=_job_refresh_stock_data,
        trigger=CronTrigger(hour=6, minute=30, timezone="Asia/Kolkata"),
        id="daily_stock_refresh",
        name="Daily Stock Data Refresh",
        replace_existing=True,
        misfire_grace_time=3600,
    )

    # Job 2: Check price alerts every 30 minutes
    _scheduler.add_job(
        func=_job_check_price_alerts,
        trigger=IntervalTrigger(minutes=30),
        id="price_alert_check",
        name="Price Alert Check",
        replace_existing=True,
    )

    _scheduler.start()
    logger.info("APScheduler started — %d jobs scheduled.", len(_scheduler.get_jobs()))


def stop_scheduler():
    """Stop the scheduler gracefully."""
    global _scheduler
    if _scheduler and _scheduler.running:
        _scheduler.shutdown(wait=False)
        logger.info("APScheduler stopped.")


# ---------------------------------------------------------------------------
# Job implementations
# ---------------------------------------------------------------------------

def _job_refresh_stock_data():
    """
    Download fresh OHLCV data for all supported stocks.
    Runs daily at 6:30 AM IST (before NSE market open at 9:15 AM).
    """
    from app.services.data_collector import download_all_stocks
    logger.info("Running daily stock data refresh job...")
    db = SessionLocal()
    try:
        results = download_all_stocks(db, period="5d")  # Only fetch last 5 days (incremental)
        success = sum(1 for r in results if r.get("success"))
        logger.info("Daily refresh complete: %d/%d stocks updated.", success, len(results))
    except Exception as e:
        logger.error("Daily refresh job failed: %s", e)
    finally:
        db.close()


def _job_check_price_alerts():
    """
    Check all active price alerts and mark triggered ones.
    Compares each alert's target price against the latest stock price.
    """
    from app.models.alert import PriceAlert
    from app.services.data_collector import get_stock_dataframe

    logger.info("Checking price alerts...")
    db = SessionLocal()
    try:
        alerts = db.query(PriceAlert).filter(PriceAlert.triggered == False).all()
        triggered_count = 0

        for alert in alerts:
            df = get_stock_dataframe(db, alert.ticker)
            if df is None or df.empty:
                continue

            current_price = float(df["Close"].iloc[-1])

            should_trigger = (
                (alert.direction == "above" and current_price >= alert.target_price) or
                (alert.direction == "below" and current_price <= alert.target_price)
            )

            if should_trigger:
                alert.triggered = True
                alert.triggered_at = datetime.now(timezone.utc)
                triggered_count += 1
                logger.info(
                    "Alert TRIGGERED: %s %s ₹%.2f (current: ₹%.2f)",
                    alert.ticker, alert.direction, alert.target_price, current_price
                )

        if triggered_count:
            db.commit()
        logger.info("Alert check done: %d triggered.", triggered_count)

    except Exception as e:
        db.rollback()
        logger.error("Price alert check failed: %s", e)
    finally:
        db.close()
