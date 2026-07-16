# =============================================================================
# Risk Analysis Service
# =============================================================================
# Computes key risk metrics per stock:
#   - Annualised volatility (standard deviation of daily returns)
#   - Maximum drawdown (peak-to-trough decline)
#   - Sharpe ratio (risk-adjusted return)
#   - Beta (vs. Nifty 50 benchmark)
#   - Composite risk score (0–100)
#   - Suggested stop-loss price
# =============================================================================

import logging
from typing import Dict, Any

import numpy as np
import pandas as pd
import yfinance as yf

logger = logging.getLogger("smartstock.risk")

# Nifty 50 benchmark for Beta calculation
BENCHMARK_TICKER = "^NSEI"

# Risk-free rate (approx. India 10Y G-Sec rate, annualised)
RISK_FREE_RATE = 0.07  # 7%


def calculate_risk(df: pd.DataFrame) -> Dict[str, Any]:
    """
    Run full risk analysis on historical OHLCV data.
    
    Parameters:
        df: DataFrame with at least 'Close' column (50+ rows recommended)
    
    Returns:
        {
            "volatility_pct":   23.4,   # annualised volatility in %
            "max_drawdown_pct": -18.2,  # maximum drawdown in %
            "sharpe_ratio":      1.23,
            "beta":              1.05,
            "risk_score":        45,    # 0 (safe) to 100 (very risky)
            "risk_level":       "Medium Risk",
            "stop_loss":        1234.56,
            "current_price":    1300.00,
            "var_95":           -2.1,   # 1-day 95% Value at Risk in %
        }
    """
    if df is None or len(df) < 20:
        return _empty_risk()

    vol     = _annualised_volatility(df)
    dd      = _max_drawdown(df)
    sharpe  = _sharpe_ratio(df)
    beta    = _calculate_beta(df)
    var_95  = _value_at_risk(df)
    score   = _composite_score(vol, dd, sharpe, beta)
    level   = _risk_level(score)

    current_price = float(df["Close"].iloc[-1])
    stop_loss     = _suggested_stop_loss(current_price, vol)

    return {
        "volatility_pct":   vol,
        "max_drawdown_pct": dd,
        "sharpe_ratio":     sharpe,
        "beta":             beta,
        "var_95":           var_95,
        "risk_score":       score,
        "risk_level":       level,
        "stop_loss":        stop_loss,
        "current_price":    round(current_price, 2),
    }


def _annualised_volatility(df: pd.DataFrame) -> float:
    """Annualised standard deviation of daily returns (in %)."""
    returns = df["Close"].pct_change().dropna()
    if returns.empty:
        return 0.0
    return round(float(returns.std() * np.sqrt(252) * 100), 2)


def _max_drawdown(df: pd.DataFrame) -> float:
    """Maximum peak-to-trough decline over the period (in %)."""
    prices = df["Close"]
    peak = prices.cummax()
    drawdown = (prices - peak) / peak * 100
    return round(float(drawdown.min()), 2)


def _sharpe_ratio(df: pd.DataFrame) -> float:
    """Annualised Sharpe ratio."""
    returns = df["Close"].pct_change().dropna()
    if returns.empty or returns.std() == 0:
        return 0.0
    daily_rf = RISK_FREE_RATE / 252
    excess   = returns.mean() - daily_rf
    sharpe   = np.sqrt(252) * excess / returns.std()
    return round(float(sharpe), 2)


def _calculate_beta(df: pd.DataFrame) -> float:
    """Beta vs. Nifty 50 benchmark."""
    try:
        bench = yf.Ticker(BENCHMARK_TICKER).history(period="1y")
        if bench.empty:
            return 1.0

        stock_ret = df["Close"].pct_change().dropna()
        bench_ret = bench["Close"].pct_change().dropna()

        min_len = min(len(stock_ret), len(bench_ret))
        sv = stock_ret.tail(min_len).values
        bv = bench_ret.tail(min_len).values

        cov = np.cov(sv, bv)[0, 1]
        var = np.var(bv)
        return round(float(cov / var), 2) if var != 0 else 1.0
    except Exception as e:
        logger.warning("Beta calculation failed: %s — using default 1.0", e)
        return 1.0


def _value_at_risk(df: pd.DataFrame, confidence: float = 0.95) -> float:
    """1-day Value at Risk at 95% confidence (in %)."""
    returns = df["Close"].pct_change().dropna() * 100
    if returns.empty:
        return 0.0
    var = float(np.percentile(returns, (1 - confidence) * 100))
    return round(var, 2)


def _suggested_stop_loss(current_price: float, volatility: float) -> float:
    """Stop-loss = current price minus 2× daily std (2-sigma rule)."""
    daily_std_pct = volatility / np.sqrt(252)
    return round(current_price * (1 - 2 * daily_std_pct / 100), 2)


def _composite_score(vol: float, dd: float, sharpe: float, beta: float) -> int:
    """Heuristic 0–100 composite risk score."""
    vol_score    = min(vol / 60 * 40, 40)
    dd_score     = min(abs(dd) / 50 * 30, 30)
    sharpe_score = max(15 - sharpe * 5, 0)
    beta_score   = min(max((beta - 0.5) * 15, 0), 15)
    total = vol_score + dd_score + sharpe_score + beta_score
    return int(round(min(max(total, 0), 100)))


def _risk_level(score: int) -> str:
    if score <= 30:  return "Low Risk"
    if score <= 60:  return "Medium Risk"
    return "High Risk"


def _empty_risk() -> Dict[str, Any]:
    return {
        "volatility_pct": 0.0, "max_drawdown_pct": 0.0, "sharpe_ratio": 0.0,
        "beta": 1.0, "var_95": 0.0, "risk_score": 50, "risk_level": "Unknown",
        "stop_loss": 0.0, "current_price": 0.0,
    }
