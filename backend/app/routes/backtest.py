# =============================================================================
# Backtest Route
# =============================================================================

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.services.data_collector import get_stock_dataframe
from app.services.backtest import run_backtest

router = APIRouter(prefix="/backtest", tags=["Backtesting"])


@router.get("/{ticker}", summary="Run strategy backtest for a stock")
def backtest_stock(
    ticker: str,
    start_date: Optional[str] = Query(None, description="YYYY-MM-DD"),
    end_date: Optional[str] = Query(None, description="YYYY-MM-DD"),
    db: Session = Depends(get_db),
):
    """
    Simulate the AI BUY/SELL strategy on historical data.
    Compare portfolio performance vs. simple buy-and-hold.
    Returns equity curve data for charting.
    """
    ticker = ticker.upper()
    df = get_stock_dataframe(db, ticker)

    if df is None or df.empty:
        return {"success": False, "error": f"No data for {ticker}"}

    result = run_backtest(df, ticker, start_date, end_date)
    return {"success": True, "data": result}
