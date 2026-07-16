# Models package — import all models so Base.metadata knows about them
from app.models.user import User
from app.models.stock import StockPrice, NewsArticle, PredictionHistory
from app.models.portfolio import Watchlist, Portfolio
from app.models.alert import PriceAlert

__all__ = [
    "User",
    "StockPrice",
    "NewsArticle",
    "PredictionHistory",
    "Watchlist",
    "Portfolio",
    "PriceAlert",
]
