# =============================================================================
# Technical Indicators Service
# =============================================================================
# Computes MA5, MA20, RSI, MACD, Bollinger Bands from a stock DataFrame.
# All functions accept a pandas DataFrame with a 'Close' column.
# =============================================================================

import pandas as pd
import numpy as np
from typing import Dict, Any, Optional


def compute_all_indicators(df: pd.DataFrame) -> Dict[str, Any]:
    """
    Run all technical indicators on historical price data.
    Returns a structured dict ready for API responses and ML feature engineering.
    """
    if df is None or len(df) < 20:
        return _empty_indicators()

    close = df["Close"]
    result = {}

    # Moving Averages
    ma5  = close.rolling(5).mean()
    ma20 = close.rolling(20).mean()
    ma50 = close.rolling(50).mean()
    ema20 = close.ewm(span=20, adjust=False).mean()

    result["ma5"]  = _safe_float(ma5.iloc[-1])
    result["ma20"] = _safe_float(ma20.iloc[-1])
    result["ma50"] = _safe_float(ma50.iloc[-1])
    result["ema20"] = _safe_float(ema20.iloc[-1])

    # RSI (14-period)
    rsi_series = _compute_rsi(close, 14)
    result["rsi"] = _safe_float(rsi_series.iloc[-1]) if not rsi_series.dropna().empty else 50.0
    result["rsi_status"] = _rsi_status(result["rsi"])

    # MACD (12, 26, 9)
    macd_line, signal_line, histogram = _compute_macd(close)
    result["macd_line"]   = _safe_float(macd_line.iloc[-1])
    result["macd_signal"] = _safe_float(signal_line.iloc[-1])
    result["macd_hist"]   = _safe_float(histogram.iloc[-1])
    result["macd_status"] = "Bullish" if result["macd_hist"] > 0 else "Bearish"

    # Bollinger Bands (20-period, 2 std)
    bb_upper, bb_middle, bb_lower = _compute_bollinger(close, 20, 2)
    result["bb_upper"]  = _safe_float(bb_upper.iloc[-1])
    result["bb_middle"] = _safe_float(bb_middle.iloc[-1])
    result["bb_lower"]  = _safe_float(bb_lower.iloc[-1])

    # Price position
    current_price = _safe_float(close.iloc[-1])
    prev_price    = _safe_float(close.iloc[-2]) if len(close) > 1 else current_price
    result["current_price"]    = current_price
    result["change"]           = round(current_price - prev_price, 2)
    result["change_percent"]   = round(((current_price - prev_price) / prev_price) * 100, 2) if prev_price else 0.0

    # Trend (MA5 vs MA20)
    if result["ma5"] > result["ma20"] > 0:
        result["trend"] = "Bullish"
    elif result["ma5"] < result["ma20"]:
        result["trend"] = "Bearish"
    else:
        result["trend"] = "Neutral"

    # Support / Resistance (pivot points from last 5 days)
    result["support_resistance"] = _pivot_levels(df)

    # Volume analysis
    if "Volume" in df.columns:
        vol_series = df["Volume"]
        result["latest_volume"] = int(vol_series.iloc[-1])
        result["avg_volume"]    = int(vol_series.tail(20).mean())
        vol_ratio = result["latest_volume"] / max(result["avg_volume"], 1)
        result["volume_ratio"]  = round(vol_ratio, 2)
        result["volume_status"] = "High" if vol_ratio > 1.5 else ("Low" if vol_ratio < 0.5 else "Normal")
    
    # Build time-series for chart overlays (last 60 data points)
    tail = df.tail(60).copy()
    tail["MA5"]    = close.tail(60).rolling(5).mean()
    tail["MA20"]   = close.tail(60).rolling(20).mean()
    tail["RSI"]    = _compute_rsi(close, 14).tail(60)
    tail["MACD"]   = _compute_macd(close)[0].tail(60)
    tail["Signal"] = _compute_macd(close)[1].tail(60)
    tail["MACDHist"] = _compute_macd(close)[2].tail(60)

    result["series"] = _build_series(tail)
    return result


def get_ml_features(df: pd.DataFrame) -> Optional[pd.DataFrame]:
    """
    Build a feature DataFrame for ML training.
    Returns DataFrame with columns: MA5, MA20, RSI, MACD, BB_width, Volume_ratio
    and a binary label: 1 if next-day close > today's close, else 0.
    """
    if df is None or len(df) < 30:
        return None

    close = df["Close"]
    ma5   = close.rolling(5).mean()
    ma20  = close.rolling(20).mean()
    rsi   = _compute_rsi(close, 14)
    macd, signal, _ = _compute_macd(close)
    bb_upper, bb_lower = _compute_bollinger(close, 20, 2)[:2]

    features = pd.DataFrame({
        "MA5":        ma5,
        "MA20":       ma20,
        "MA5_MA20":   ma5 - ma20,               # crossover signal
        "RSI":        rsi,
        "MACD":       macd,
        "MACD_Signal": macd - signal,            # MACD histogram
        "BB_Width":   (bb_upper - bb_lower) / close,  # volatility proxy
    })

    if "Volume" in df.columns:
        vol = df["Volume"]
        features["Volume_Ratio"] = vol / vol.rolling(20).mean()

    # Binary label: 1 = price goes UP tomorrow, 0 = DOWN
    features["Label"] = (close.shift(-1) > close).astype(int)

    # Drop rows with NaN (from rolling windows) and future-leak (last row)
    features = features.dropna()
    if len(features) == 0:
        return None
    features = features.iloc[:-1]  # Remove last row (no future label)
    return features


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _compute_rsi(close: pd.Series, period: int = 14) -> pd.Series:
    """Wilder's RSI calculation."""
    delta = close.diff()
    gain  = delta.clip(lower=0)
    loss  = -delta.clip(upper=0)
    avg_gain = gain.rolling(window=period, min_periods=period).mean()
    avg_loss = loss.rolling(window=period, min_periods=period).mean()
    rs  = avg_gain / avg_loss.replace(0, 1e-9)
    rsi = 100 - (100 / (1 + rs))
    return rsi


def _compute_macd(close: pd.Series, fast=12, slow=26, signal=9):
    """Standard MACD (line, signal, histogram)."""
    ema_fast   = close.ewm(span=fast, adjust=False).mean()
    ema_slow   = close.ewm(span=slow, adjust=False).mean()
    macd_line  = ema_fast - ema_slow
    signal_line = macd_line.ewm(span=signal, adjust=False).mean()
    histogram  = macd_line - signal_line
    return macd_line, signal_line, histogram


def _compute_bollinger(close: pd.Series, window=20, num_std=2):
    """Bollinger Bands — upper, middle (SMA), lower."""
    sma   = close.rolling(window).mean()
    std   = close.rolling(window).std()
    upper = sma + num_std * std
    lower = sma - num_std * std
    return upper, sma, lower


def _rsi_status(rsi: float) -> str:
    if rsi > 70:  return "Overbought"
    if rsi < 30:  return "Oversold"
    if rsi > 55:  return "Healthy Bullish"
    if rsi < 45:  return "Mildly Bearish"
    return "Neutral"


def _pivot_levels(df: pd.DataFrame) -> Dict[str, float]:
    """Classic pivot point support/resistance from last 5 sessions."""
    if len(df) < 5:
        return {}
    recent = df.tail(5)
    h = float(recent["High"].max())
    l = float(recent["Low"].min())
    c = float(recent["Close"].iloc[-1])
    p  = (h + l + c) / 3
    r1 = 2 * p - l
    s1 = 2 * p - h
    r2 = p + (h - l)
    s2 = p - (h - l)
    return {
        "pivot": round(p, 2),
        "resistance_1": round(r1, 2),
        "support_1": round(s1, 2),
        "resistance_2": round(r2, 2),
        "support_2": round(s2, 2),
    }


def _build_series(df: pd.DataFrame) -> Dict[str, list]:
    """Convert tail DataFrame into chart-ready series lists."""
    dates = df["Date"].dt.strftime("%b %d").tolist() if "Date" in df.columns else list(range(len(df)))
    return {
        "dates":   dates,
        "close":   _round_list(df["Close"].tolist()),
        "open":    _round_list(df["Open"].tolist()) if "Open" in df.columns else [],
        "high":    _round_list(df["High"].tolist()) if "High" in df.columns else [],
        "low":     _round_list(df["Low"].tolist())  if "Low"  in df.columns else [],
        "ma5":     _round_list(df["MA5"].tolist()),
        "ma20":    _round_list(df["MA20"].tolist()),
        "rsi":     _round_list(df["RSI"].tolist()),
        "macd":    _round_list(df["MACD"].tolist()),
        "signal":  _round_list(df["Signal"].tolist()),
        "macd_hist": _round_list(df["MACDHist"].tolist()),
    }


def _round_list(lst) -> list:
    return [round(x, 2) if x is not None and not (isinstance(x, float) and np.isnan(x)) else None for x in lst]


def _safe_float(val) -> float:
    try:
        f = float(val)
        return round(f, 2) if not np.isnan(f) else 0.0
    except Exception:
        return 0.0


def _empty_indicators() -> Dict[str, Any]:
    return {
        "ma5": 0.0, "ma20": 0.0, "ma50": 0.0, "ema20": 0.0,
        "rsi": 50.0, "rsi_status": "Neutral",
        "macd_line": 0.0, "macd_signal": 0.0, "macd_hist": 0.0, "macd_status": "Neutral",
        "bb_upper": 0.0, "bb_middle": 0.0, "bb_lower": 0.0,
        "current_price": 0.0, "change": 0.0, "change_percent": 0.0,
        "trend": "Neutral", "support_resistance": {},
        "latest_volume": 0, "avg_volume": 0, "volume_ratio": 1.0, "volume_status": "Normal",
        "series": {"dates": [], "close": [], "ma5": [], "ma20": [], "rsi": [], "macd": [], "signal": [], "macd_hist": []},
    }
