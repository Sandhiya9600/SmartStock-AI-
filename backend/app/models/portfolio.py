# =============================================================================
# Portfolio & Watchlist Models
# =============================================================================

from sqlalchemy import Column, Integer, String, Float, DateTime, Date, ForeignKey
from sqlalchemy.sql import func
from app.database import Base


class Watchlist(Base):
    """
    Tracks which stocks a user is watching.
    Each user can have multiple stocks on their watchlist.
    """
    __tablename__ = "watchlist"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    ticker = Column(String(20), nullable=False)
    added_at = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<Watchlist(user={self.user_id}, ticker={self.ticker})>"

    def to_dict(self):
        return {
            "id": self.id,
            "ticker": self.ticker,
            "added_at": str(self.added_at) if self.added_at else "",
        }


class Portfolio(Base):
    """
    Stores stock holdings — each row represents a buy transaction.
    Users can have multiple entries for the same stock (averaging).
    """
    __tablename__ = "portfolio"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    ticker = Column(String(20), nullable=False)
    shares = Column(Float, nullable=False)
    purchase_price = Column(Float, nullable=False)
    purchase_date = Column(String(20), nullable=True)
    added_at = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<Portfolio(user={self.user_id}, {self.ticker} x{self.shares})>"

    def to_dict(self):
        return {
            "id": self.id,
            "ticker": self.ticker,
            "shares": self.shares,
            "purchase_price": round(self.purchase_price, 2),
            "purchase_date": self.purchase_date or "",
        }
