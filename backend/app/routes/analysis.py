# =============================================================================
# Analysis Routes — Technical Indicators, Prediction, Sentiment, Recommendation
# =============================================================================

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.config import SUPPORTED_STOCKS
from app.services.data_collector import get_stock_dataframe, fetch_news
from app.services.technical import compute_all_indicators
from app.services.prediction import predict_direction
from app.services.sentiment import analyze_sentiment
from app.services.recommendation import generate_recommendation
from app.services.risk import calculate_risk

router = APIRouter(prefix="/analysis", tags=["Analysis"])


def _require_df(ticker: str, db: Session):
    """Load stock dataframe or raise 404."""
    df = get_stock_dataframe(db, ticker)
    if df is None or df.empty:
        raise HTTPException(status_code=404, detail=f"No data available for {ticker}.")
    return df


@router.get("/{ticker}/technical", summary="Get technical indicators")
def get_technical(ticker: str, db: Session = Depends(get_db)):
    """Returns MA5, MA20, RSI, MACD, Bollinger Bands, support/resistance, trend."""
    ticker = ticker.upper()
    df = _require_df(ticker, db)
    indicators = compute_all_indicators(df)
    return {"success": True, "data": {"ticker": ticker, **indicators}}


@router.get("/{ticker}/prediction", summary="Get ML price direction prediction")
def get_prediction(ticker: str, db: Session = Depends(get_db)):
    """
    Trains/loads Random Forest model and predicts next-day price direction.
    Returns: direction (UP/DOWN), confidence %, feature importance.
    """
    ticker = ticker.upper()
    df = _require_df(ticker, db)
    result = predict_direction(df, ticker, db)
    return {"success": True, "data": {"ticker": ticker, **result}}


@router.get("/{ticker}/sentiment", summary="Get news sentiment analysis")
def get_sentiment(ticker: str, db: Session = Depends(get_db)):
    """Fetches news and runs TextBlob+VADER sentiment analysis."""
    ticker = ticker.upper()
    articles = fetch_news(db, ticker, max_articles=10)
    sentiment = analyze_sentiment(articles)
    return {
        "success": True,
        "data": {
            "ticker": ticker,
            "articles": articles,
            **sentiment,
        }
    }


@router.get("/{ticker}/recommendation", summary="Get BUY/SELL/HOLD recommendation with explanation")
def get_recommendation(ticker: str, db: Session = Depends(get_db)):
    """
    The KEY endpoint — returns:
        - BUY / SELL / HOLD recommendation
        - Confidence score
        - Plain-English explanation
        - Bullish/bearish factors
        - What-If scenarios
    """
    ticker = ticker.upper()
    df = _require_df(ticker, db)

    # Gather all signals
    prediction  = predict_direction(df, ticker, db)
    articles    = fetch_news(db, ticker, max_articles=10)
    sentiment   = analyze_sentiment(articles)
    risk        = calculate_risk(df)
    rec         = generate_recommendation(df, ticker, prediction, sentiment)

    return {
        "success": True,
        "data": {
            "ticker":    ticker,
            "name":      SUPPORTED_STOCKS.get(ticker, {}).get("name", ticker),
            **rec,
            "risk":      risk,
            "prediction": prediction,
            "sentiment":  sentiment,
        }
    }


@router.get("/{ticker}/full", summary="Full analysis in one call (for Stock Detail page)")
def get_full_analysis(ticker: str, db: Session = Depends(get_db)):
    """
    Aggregate endpoint that combines all analysis into a single response.
    Reduces round-trips for the Stock Detail page.
    """
    ticker = ticker.upper()
    df = _require_df(ticker, db)

    indicators  = compute_all_indicators(df)
    prediction  = predict_direction(df, ticker, db)
    articles    = fetch_news(db, ticker, max_articles=8)
    sentiment   = analyze_sentiment(articles)
    risk        = calculate_risk(df)
    rec         = generate_recommendation(df, ticker, prediction, sentiment)

    info = SUPPORTED_STOCKS.get(ticker, {})

    # Extract current price info from dataframe
    current_price = round(float(df["Close"].iloc[-1]), 2) if not df.empty else 0
    prev_price    = round(float(df["Close"].iloc[-2]), 2) if len(df) > 1 else current_price
    change        = round(current_price - prev_price, 2)
    change_pct    = round((change / prev_price) * 100, 2) if prev_price else 0

    return {
        "success": True,
        "data": {
            "ticker":         ticker,
            "name":           info.get("name", ticker),
            "sector":         info.get("sector", "Unknown"),
            "description":    info.get("description", ""),
            "current_price":  current_price,
            "change":         change,
            "change_percent": change_pct,
            "indicators":     indicators,
            "prediction":     prediction,
            "sentiment":      {**sentiment, "articles": articles},
            "risk":           risk,
            **rec,
        }
    }
