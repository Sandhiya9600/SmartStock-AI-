# =============================================================================
# Stock Data Models — OHLCV Prices, News, Prediction History
# =============================================================================

from sqlalchemy import Column, Integer, String, Float, DateTime, Date, Text
from sqlalchemy.sql import func
from app.database import Base


class StockPrice(Base):
    """
    Stores daily OHLCV (Open, High, Low, Close, Volume) data per stock.
    Updated daily via the background scheduler using yfinance.
    """
    __tablename__ = "stock_prices"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    ticker = Column(String(20), nullable=False, index=True)
    date = Column(Date, nullable=False, index=True)
    open = Column(Float, nullable=False)
    high = Column(Float, nullable=False)
    low = Column(Float, nullable=False)
    close = Column(Float, nullable=False)
    volume = Column(Float, nullable=False)

    # Composite unique constraint: one row per ticker per date
    __table_args__ = (
        {"sqlite_autoincrement": True},
    )

    def __repr__(self):
        return f"<StockPrice({self.ticker} {self.date} C={self.close})>"

    def to_dict(self):
        return {
            "date": str(self.date),
            "open": round(self.open, 2),
            "high": round(self.high, 2),
            "low": round(self.low, 2),
            "close": round(self.close, 2),
            "volume": int(self.volume),
        }


class NewsArticle(Base):
    """
    Stores fetched news headlines per stock for sentiment analysis.
    Cached to avoid hammering external news sources.
    """
    __tablename__ = "news_articles"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    ticker = Column(String(20), nullable=False, index=True)
    title = Column(Text, nullable=False)
    url = Column(Text, nullable=True)
    source = Column(String(100), nullable=True, default="Unknown")
    published_at = Column(String(50), nullable=True)
    fetched_at = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<NewsArticle({self.ticker}: {self.title[:40]})>"

    def to_dict(self):
        return {
            "title": self.title,
            "url": self.url,
            "source": self.source,
            "published_at": self.published_at or "",
            "fetched_at": str(self.fetched_at) if self.fetched_at else "",
        }


class PredictionHistory(Base):
    """
    Logs every AI prediction for audit trail and model accuracy tracking.
    Stores predicted direction, confidence, and (later) actual outcome.
    """
    __tablename__ = "prediction_history"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    ticker = Column(String(20), nullable=False, index=True)
    prediction_date = Column(Date, nullable=False)
    predicted_direction = Column(String(10), nullable=False)  # "UP" or "DOWN"
    confidence = Column(Float, nullable=False)
    recommendation = Column(String(10), nullable=True)  # "BUY", "SELL", "HOLD"
    actual_direction = Column(String(10), nullable=True)  # filled in later
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<Prediction({self.ticker} {self.prediction_date} → {self.predicted_direction})>"
