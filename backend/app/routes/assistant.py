# =============================================================================
# Assistant Route — Bilingual Chat
# =============================================================================

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.services.assistant import process_query
from app.services.data_collector import get_stock_dataframe, fetch_news
from app.services.recommendation import generate_recommendation
from app.services.prediction import predict_direction
from app.services.sentiment import analyze_sentiment

router = APIRouter(prefix="/assistant", tags=["Bilingual Assistant"])


class QueryRequest(BaseModel):
    query: str


@router.post("/query", summary="Ask a stock question in English, Tamil, or Hindi")
def ask_assistant(req: QueryRequest, db: Session = Depends(get_db)):
    """
    Process a natural language question about stocks.
    
    Supports English, Tamil (தமிழ்), and Hindi (हिंदी).
    Automatically detects the language and responds in the same language.
    
    Example queries:
        EN: "Should I buy TCS today?"
        TA: "TCS பங்கை வாங்கலாமா?"
        HI: "क्या मुझे आज TCS खरीदना चाहिए?"
    """
    query = req.query.strip()

    if not query:
        return {
            "success": False,
            "error": "Please type a question.",
        }

    # Try to find ticker and pre-fetch recommendation data
    recommendation_data = None
    try:
        from app.services.assistant import _extract_ticker
        ticker = _extract_ticker(query)

        if ticker:
            df = get_stock_dataframe(db, ticker)
            if df is not None and not df.empty:
                prediction = predict_direction(df, ticker, db)
                articles   = fetch_news(db, ticker, max_articles=5)
                sentiment  = analyze_sentiment(articles)
                rec        = generate_recommendation(df, ticker, prediction, sentiment)
                recommendation_data = {
                    **rec,
                    "risk_level": "Medium Risk",  # simplified for assistant
                }
    except Exception:
        pass  # Fall back to ticker-only response

    result = process_query(query, recommendation_data)

    return {
        "success": True,
        "data": result,
    }
