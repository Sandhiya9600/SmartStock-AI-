# =============================================================================
# Portfolio & Watchlist Routes
# =============================================================================

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.config import normalize_ticker
from app.models.portfolio import Portfolio, Watchlist
from app.models.user import User
from app.services.auth import require_user
from app.services.portfolio_service import analyze_portfolio

router = APIRouter(tags=["Portfolio & Watchlist"])


# ---------------------------------------------------------------------------
# Portfolio
# ---------------------------------------------------------------------------

class AddHoldingRequest(BaseModel):
    ticker: str
    shares: float
    purchase_price: float
    purchase_date: Optional[str] = ""


@router.get("/portfolio", summary="Get portfolio holdings and P&L")
def get_portfolio(
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    """Returns all portfolio holdings with current P&L analysis."""
    holdings = (
        db.query(Portfolio)
        .filter(Portfolio.user_id == user.id)
        .all()
    )
    holdings_data = [h.to_dict() for h in holdings]
    analysis = analyze_portfolio(holdings_data, db)
    return {"success": True, "data": analysis}


@router.post("/portfolio", summary="Add a stock holding")
def add_holding(
    req: AddHoldingRequest,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    """Add a new stock holding to the portfolio."""
    ticker = normalize_ticker(req.ticker)

    if req.shares <= 0:
        raise HTTPException(status_code=400, detail="Shares must be greater than zero.")
    if req.purchase_price <= 0:
        raise HTTPException(status_code=400, detail="Purchase price must be greater than zero.")

    holding = Portfolio(
        user_id=user.id,
        ticker=ticker,
        shares=req.shares,
        purchase_price=req.purchase_price,
        purchase_date=req.purchase_date,
    )
    db.add(holding)
    db.commit()
    db.refresh(holding)

    return {"success": True, "data": holding.to_dict(), "message": f"Added {ticker} to portfolio."}


@router.delete("/portfolio/{holding_id}", summary="Remove a holding")
def remove_holding(
    holding_id: int,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    """Remove a stock holding by ID."""
    holding = (
        db.query(Portfolio)
        .filter(Portfolio.id == holding_id, Portfolio.user_id == user.id)
        .first()
    )
    if not holding:
        raise HTTPException(status_code=404, detail="Holding not found.")

    db.delete(holding)
    db.commit()
    return {"success": True, "message": f"Removed holding #{holding_id}."}


# ---------------------------------------------------------------------------
# Watchlist
# ---------------------------------------------------------------------------

class AddWatchlistRequest(BaseModel):
    ticker: str


@router.get("/watchlist", summary="Get user's watchlist")
def get_watchlist(
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    """Returns all tickers on the user's watchlist."""
    items = (
        db.query(Watchlist)
        .filter(Watchlist.user_id == user.id)
        .all()
    )
    return {"success": True, "data": [w.to_dict() for w in items]}


@router.post("/watchlist", summary="Add a stock to watchlist")
def add_to_watchlist(
    req: AddWatchlistRequest,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    """Add a ticker to the user's watchlist (no duplicates)."""
    ticker = normalize_ticker(req.ticker)

    existing = (
        db.query(Watchlist)
        .filter(Watchlist.user_id == user.id, Watchlist.ticker == ticker)
        .first()
    )
    if existing:
        raise HTTPException(status_code=409, detail=f"{ticker} is already on your watchlist.")

    item = Watchlist(user_id=user.id, ticker=ticker)
    db.add(item)
    db.commit()
    db.refresh(item)

    return {"success": True, "data": item.to_dict(), "message": f"Added {ticker} to watchlist."}


@router.delete("/watchlist/{ticker}", summary="Remove from watchlist")
def remove_from_watchlist(
    ticker: str,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    """Remove a ticker from the user's watchlist."""
    ticker = normalize_ticker(ticker)
    item = (
        db.query(Watchlist)
        .filter(Watchlist.user_id == user.id, Watchlist.ticker == ticker)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail=f"{ticker} not found on your watchlist.")

    db.delete(item)
    db.commit()
    return {"success": True, "message": f"Removed {ticker} from watchlist."}
