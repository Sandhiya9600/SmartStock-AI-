# =============================================================================
# Portfolio Service — P&L, Allocation, Risk Summary
# =============================================================================

import logging
from typing import Dict, Any, List

import yfinance as yf
import pandas as pd

from app.services.risk import calculate_risk
from app.services.data_collector import get_stock_dataframe

logger = logging.getLogger("smartstock.portfolio")


def analyze_portfolio(holdings: List[Dict[str, Any]], db=None) -> Dict[str, Any]:
    """
    Analyze a portfolio of stock holdings.
    
    Parameters:
        holdings: List of dicts from Portfolio model (ticker, shares, purchase_price)
        db: SQLAlchemy session (optional — used to fetch local price data)
    
    Returns:
        {
            "total_invested":   100000.0,
            "total_current":    115000.0,
            "total_profit":      15000.0,
            "total_roi_pct":      15.0,
            "holdings":         [...],
            "allocation":       {"TCS.NS": 45.2, ...},
            "portfolio_risk":    {...}
        }
    """
    if not holdings:
        return {
            "total_invested": 0, "total_current": 0, "total_profit": 0,
            "total_roi_pct": 0, "holdings": [], "allocation": {}, "portfolio_risk": {}
        }

    results = []
    total_invested = 0.0
    total_current  = 0.0

    for h in holdings:
        ticker     = h.get("ticker", "").upper()
        shares     = float(h.get("shares", 0))
        buy_price  = float(h.get("purchase_price", 0))

        invested = shares * buy_price
        total_invested += invested

        # Get current price
        current_price = _get_latest_price(ticker, db)
        current_value = shares * current_price
        total_current += current_value

        profit = current_value - invested
        roi    = (profit / invested * 100) if invested > 0 else 0.0

        results.append({
            "id":             h.get("id"),
            "ticker":         ticker,
            "shares":         shares,
            "purchase_price": round(buy_price, 2),
            "current_price":  round(current_price, 2),
            "invested":       round(invested, 2),
            "current_value":  round(current_value, 2),
            "profit":         round(profit, 2),
            "roi_pct":        round(roi, 2),
            "purchase_date":  h.get("purchase_date", ""),
        })

    total_profit = total_current - total_invested
    total_roi    = (total_profit / total_invested * 100) if total_invested > 0 else 0.0

    # Allocation percentages
    allocation = {}
    for r in results:
        if total_current > 0:
            allocation[r["ticker"]] = round(r["current_value"] / total_current * 100, 1)

    # Simple portfolio-level risk (weighted avg of individual risks)
    portfolio_risk = _portfolio_level_risk(results, db)

    return {
        "total_invested": round(total_invested, 2),
        "total_current":  round(total_current, 2),
        "total_profit":   round(total_profit, 2),
        "total_roi_pct":  round(total_roi, 2),
        "holdings":       results,
        "allocation":     allocation,
        "portfolio_risk": portfolio_risk,
    }


def _get_latest_price(ticker: str, db=None) -> float:
    """Fetch latest price from DB or yfinance fallback."""
    if db:
        df = get_stock_dataframe(db, ticker)
        if df is not None and not df.empty:
            return float(df["Close"].iloc[-1])
    try:
        hist = yf.Ticker(ticker).history(period="5d")
        if not hist.empty:
            return float(hist["Close"].iloc[-1])
    except Exception as e:
        logger.warning("Price fetch failed for %s: %s", ticker, e)
    return 0.0


def _portfolio_level_risk(results: List[Dict], db) -> Dict[str, Any]:
    """Compute portfolio-level weighted average risk metrics."""
    if not results or db is None:
        return {}

    total_val  = sum(r["current_value"] for r in results)
    w_vol      = 0.0
    w_sharpe   = 0.0

    for r in results:
        weight = r["current_value"] / total_val if total_val > 0 else 0
        df = get_stock_dataframe(db, r["ticker"])
        if df is not None and len(df) >= 20:
            risk = calculate_risk(df)
            w_vol   += weight * risk.get("volatility_pct", 0)
            w_sharpe += weight * risk.get("sharpe_ratio", 0)

    return {
        "weighted_volatility": round(w_vol, 2),
        "weighted_sharpe":     round(w_sharpe, 2),
        "diversification":     len(results),
    }
