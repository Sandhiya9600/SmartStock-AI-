# =============================================================================
# Price Alert Model
# =============================================================================

from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey
from sqlalchemy.sql import func
from app.database import Base


class PriceAlert(Base):
    """
    Stores price alerts set by users.
    When the stock price crosses the target threshold, triggered is set to True.
    Direction: 'above' = alert when price goes above target,
               'below' = alert when price drops below target.
    """
    __tablename__ = "price_alerts"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    ticker = Column(String(20), nullable=False)
    target_price = Column(Float, nullable=False)
    direction = Column(String(10), nullable=False, default="above")  # "above" or "below"
    triggered = Column(Boolean, default=False)
    triggered_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<PriceAlert({self.ticker} {self.direction} ₹{self.target_price})>"

    def to_dict(self):
        return {
            "id": self.id,
            "ticker": self.ticker,
            "target_price": round(self.target_price, 2),
            "direction": self.direction,
            "triggered": self.triggered,
            "triggered_at": str(self.triggered_at) if self.triggered_at else None,
            "created_at": str(self.created_at) if self.created_at else "",
        }
