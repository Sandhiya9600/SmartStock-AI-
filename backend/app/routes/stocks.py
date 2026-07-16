# =============================================================================
# Stocks Routes — Price Data, Market Overview, Search
# =============================================================================

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.config import SUPPORTED_STOCKS, STOCK_TICKERS
from app.models.stock import StockPrice
from app.services.data_collector import download_stock_data, get_stock_dataframe
from app.services.technical import compute_all_indicators

router = APIRouter(prefix="/stocks", tags=["Stocks"])


@router.get("/", summary="List all supported stocks with latest prices")
def get_all_stocks(db: Session = Depends(get_db)):
    """
    Returns all supported NSE stocks with current price and daily change.
    This powers the main Dashboard page.
    """
    results = []
    for ticker in STOCK_TICKERS:
        info = SUPPORTED_STOCKS[ticker]
        df = get_stock_dataframe(db, ticker)

        stock_data = {
            "ticker":   ticker,
            "name":     info["name"],
            "sector":   info["sector"],
            "industry": info["industry"],
            "current_price":    0.0,
            "change":           0.0,
            "change_percent":   0.0,
            "volume":           0,
            "data_available":   False,
        }

        if df is not None and len(df) >= 2:
            latest = df.iloc[-1]
            prev   = df.iloc[-2]
            change = float(latest["Close"] - prev["Close"])
            pct    = round((change / float(prev["Close"])) * 100, 2) if float(prev["Close"]) > 0 else 0.0
            stock_data.update({
                "current_price":  round(float(latest["Close"]), 2),
                "change":         round(change, 2),
                "change_percent": pct,
                "volume":         int(latest["Volume"]),
                "data_available": True,
            })

        results.append(stock_data)

    return {"success": True, "data": results, "total": len(results)}


@router.get("/search", summary="Search stocks by ticker or name")
def search_stocks(q: str = Query(..., min_length=1), db: Session = Depends(get_db)):
    """Search the supported stock universe by ticker symbol or company name."""
    q_upper = q.upper().strip()
    matches = []

    for ticker, info in SUPPORTED_STOCKS.items():
        if (q_upper in ticker or
            q_upper in info["name"].upper() or
            q_upper in info["sector"].upper()):
            matches.append({
                "ticker":   ticker,
                "name":     info["name"],
                "sector":   info["sector"],
                "industry": info["industry"],
            })

    return {"success": True, "data": matches, "query": q}


@router.get("/list", summary="Get metadata for all supported stocks")
def get_stock_list():
    """Returns all supported stocks with their metadata (no prices)."""
    data = [
        {
            "ticker":      ticker,
            "name":        info["name"],
            "sector":      info["sector"],
            "industry":    info["industry"],
            "description": info["description"],
        }
        for ticker, info in SUPPORTED_STOCKS.items()
    ]
    return {"success": True, "data": data}


@router.get("/{ticker}", summary="Get full stock data with indicators")
def get_stock(ticker: str, db: Session = Depends(get_db)):
    """
    Returns complete stock data for one ticker:
    current price, indicators, technical analysis, and historical series.
    """
    ticker = ticker.upper()

    if ticker not in SUPPORTED_STOCKS:
        raise HTTPException(status_code=404, detail=f"Ticker '{ticker}' is not supported.")

    df = get_stock_dataframe(db, ticker)
    if df is None or df.empty:
        # Try downloading now
        result = download_stock_data(db, ticker, period="1y")
        if not result["success"]:
            raise HTTPException(status_code=503, detail=f"Could not load data for {ticker}.")
        df = get_stock_dataframe(db, ticker)

    info        = SUPPORTED_STOCKS[ticker]
    indicators  = compute_all_indicators(df)

    return {
        "success": True,
        "data": {
            "ticker":      ticker,
            "name":        info["name"],
            "sector":      info["sector"],
            "industry":    info["industry"],
            "description": info["description"],
            **indicators,
        }
    }


@router.get("/{ticker}/history", summary="Get OHLCV history for charting")
def get_stock_history(
    ticker: str,
    period: str = Query("3mo", description="1mo | 3mo | 6mo | 1y"),
    db: Session = Depends(get_db),
):
    """
    Returns historical OHLCV candle data for a given period.
    Used by the price chart on the Stock Detail page.
    """
    ticker = ticker.upper()
    df = get_stock_dataframe(db, ticker)

    if df is None or df.empty:
        raise HTTPException(status_code=404, detail=f"No historical data for {ticker}.")

    # Filter by period
    period_days = {"1mo": 30, "3mo": 90, "6mo": 180, "1y": 365}
    days = period_days.get(period, 90)
    df = df.tail(days)

    candles = [
        {
            "date":   str(row["Date"])[:10],
            "open":   round(float(row["Open"]),   2),
            "high":   round(float(row["High"]),   2),
            "low":    round(float(row["Low"]),    2),
            "close":  round(float(row["Close"]),  2),
            "volume": int(row["Volume"]),
        }
        for _, row in df.iterrows()
    ]

    return {"success": True, "data": {"ticker": ticker, "period": period, "candles": candles}}


@router.post("/{ticker}/refresh", summary="Force refresh stock data from Yahoo Finance")
def refresh_stock(ticker: str, db: Session = Depends(get_db)):
    """Manually trigger a data refresh for a specific ticker."""
    ticker = ticker.upper()
    result = download_stock_data(db, ticker, period="1y")
    return {"success": result["success"], "data": result}
