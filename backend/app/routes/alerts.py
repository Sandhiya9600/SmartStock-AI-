# =============================================================================
# Alerts Routes — Price Alerts CRUD
# =============================================================================

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.config import normalize_ticker, SUPPORTED_STOCKS
from app.models.alert import PriceAlert
from app.models.user import User
from app.services.auth import require_user

router = APIRouter(prefix="/alerts", tags=["Price Alerts"])


class CreateAlertRequest(BaseModel):
    ticker: str
    target_price: float
    direction: str = "above"  # "above" or "below"


@router.get("/", summary="Get all price alerts for current user")
def get_alerts(
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    """Returns all price alerts for the authenticated user."""
    alerts = (
        db.query(PriceAlert)
        .filter(PriceAlert.user_id == user.id)
        .order_by(PriceAlert.created_at.desc())
        .all()
    )
    if not alerts:
        # Seed example alerts for the user
        from datetime import datetime, timedelta, timezone
        import random
        
        # We'll use TCS, Reliance, and Infosys as examples
        # Set TCS alert as triggered in the past
        ex1 = PriceAlert(
            user_id=user.id,
            ticker="TCS.NS",
            target_price=3900.0,
            direction="above",
            triggered=True,
            triggered_at=datetime.now(timezone.utc) - timedelta(hours=2),
            created_at=datetime.now(timezone.utc) - timedelta(days=1)
        )
        
        # Set Reliance and Infosys alerts as active
        ex2 = PriceAlert(
            user_id=user.id,
            ticker="RELIANCE.NS",
            target_price=2450.0,
            direction="below",
            triggered=False,
            created_at=datetime.now(timezone.utc) - timedelta(hours=4)
        )
        ex3 = PriceAlert(
            user_id=user.id,
            ticker="INFY.NS",
            target_price=1750.0,
            direction="above",
            triggered=False,
            created_at=datetime.now(timezone.utc) - timedelta(hours=1)
        )
        
        db.add(ex1)
        db.add(ex2)
        db.add(ex3)
        try:
            db.commit()
            alerts = (
                db.query(PriceAlert)
                .filter(PriceAlert.user_id == user.id)
                .order_by(PriceAlert.created_at.desc())
                .all()
            )
        except Exception:
            db.rollback()

    return {"success": True, "data": [a.to_dict() for a in alerts]}


@router.post("/", summary="Create a price alert")
def create_alert(
    req: CreateAlertRequest,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    """Set a new price alert. Triggers when stock crosses the target price."""
    ticker = normalize_ticker(req.ticker)

    if req.target_price <= 0:
        raise HTTPException(status_code=400, detail="Target price must be positive.")
    if req.direction not in ("above", "below"):
        raise HTTPException(status_code=400, detail="Direction must be 'above' or 'below'.")

    alert = PriceAlert(
        user_id=user.id,
        ticker=ticker,
        target_price=req.target_price,
        direction=req.direction,
    )
    db.add(alert)
    db.commit()
    db.refresh(alert)

    return {
        "success": True,
        "data": alert.to_dict(),
        "message": f"Alert created: notify when {ticker} goes {req.direction} ₹{req.target_price:.2f}",
    }


@router.delete("/{alert_id}", summary="Delete a price alert")
def delete_alert(
    alert_id: int,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    """Delete a price alert by ID."""
    alert = (
        db.query(PriceAlert)
        .filter(PriceAlert.id == alert_id, PriceAlert.user_id == user.id)
        .first()
    )
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found.")

    db.delete(alert)
    db.commit()
    return {"success": True, "message": f"Alert #{alert_id} deleted."}


@router.get("/triggered", summary="Get triggered (fired) alerts")
def get_triggered_alerts(
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    """Returns only alerts that have been triggered."""
    alerts = (
        db.query(PriceAlert)
        .filter(PriceAlert.user_id == user.id, PriceAlert.triggered == True)
        .order_by(PriceAlert.triggered_at.desc())
        .all()
    )
    return {"success": True, "data": [a.to_dict() for a in alerts], "count": len(alerts)}
