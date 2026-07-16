# =============================================================================
# Backtesting Service
# =============================================================================
# Replays the AI model's BUY/SELL signals on historical data for a given
# date range and compares portfolio performance vs. simple buy-and-hold.
#
# Strategy:
#   - Buy 1 unit when model signals UP (confidence > 55%)
#   - Sell when model signals DOWN or RSI > 70
#   - Compare cumulative return vs. buy-and-hold
# =============================================================================

import logging
from typing import Dict, Any, List, Optional
from datetime import date

import numpy as np
import pandas as pd

from app.services.technical import compute_all_indicators, _compute_rsi, _compute_macd

logger = logging.getLogger("smartstock.backtest")


def run_backtest(
    df: pd.DataFrame,
    ticker: str,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Simulate the AI strategy on historical data.
    
    Parameters:
        df:         Full historical DataFrame (Date, Open, High, Low, Close, Volume)
        ticker:     Stock ticker (for display)
        start_date: 'YYYY-MM-DD' string (optional — defaults to 1 year ago)
        end_date:   'YYYY-MM-DD' string (optional — defaults to today)
    
    Returns:
        {
            "strategy_return":   28.5,     # % return from AI strategy
            "buyhold_return":    15.2,     # % return from buy-and-hold
            "win_rate":          64.3,     # % of trades that were profitable
            "total_trades":      38,
            "max_drawdown":      -8.2,
            "sharpe_ratio":      1.85,
            "equity_curve":      [...],    # for charting
            "signals":           [...],    # list of BUY/SELL events
        }
    """
    if df is None or len(df) < 60:
        return _empty_backtest()

    # Filter to date range
    df = df.copy()
    df["Date"] = pd.to_datetime(df["Date"])

    if start_date:
        df = df[df["Date"] >= pd.to_datetime(start_date)]
    if end_date:
        df = df[df["Date"] <= pd.to_datetime(end_date)]

    if len(df) < 30:
        return _empty_backtest()

    df = df.reset_index(drop=True)

    # Pre-compute indicators
    close   = df["Close"]
    rsi_ser = _compute_rsi(close, 14)
    macd_l, macd_s, _ = _compute_macd(close)
    ma5  = close.rolling(5).mean()
    ma20 = close.rolling(20).mean()

    # ---------------------------------------------------------------------------
    # Generate signals
    # ---------------------------------------------------------------------------
    # Signal logic (rule-based proxy for the ML model):
    #   BUY  = MA5 > MA20 AND RSI in 40-70 AND MACD > Signal
    #   SELL = RSI > 70 OR MA5 < MA20
    # ---------------------------------------------------------------------------
    signals = pd.Series("HOLD", index=df.index)
    for i in range(20, len(df)):
        rsi  = rsi_ser.iloc[i]
        mac  = macd_l.iloc[i] - macd_s.iloc[i]
        ma5v = ma5.iloc[i]
        ma20v = ma20.iloc[i]

        if np.isnan(rsi) or np.isnan(ma5v) or np.isnan(ma20v):
            continue

        if ma5v > ma20v and 35 <= rsi <= 68 and mac > 0:
            signals.iloc[i] = "BUY"
        elif rsi > 70 or (ma5v < ma20v and mac < 0):
            signals.iloc[i] = "SELL"

    # ---------------------------------------------------------------------------
    # Simulate portfolio
    # ---------------------------------------------------------------------------
    initial_capital = 100_000.0   # ₹1 lakh
    capital   = initial_capital
    position  = 0                 # shares held
    equity    = [initial_capital]
    trade_log = []
    wins = losses = 0

    for i in range(1, len(df)):
        sig   = signals.iloc[i]
        price = float(close.iloc[i])
        prev  = float(close.iloc[i - 1])

        if sig == "BUY" and position == 0:
            shares = int(capital / price)
            if shares > 0:
                position = shares
                entry_price = price
                capital -= shares * price
                trade_log.append({
                    "date": str(df["Date"].iloc[i])[:10],
                    "action": "BUY",
                    "price": round(price, 2),
                    "shares": shares,
                })

        elif sig == "SELL" and position > 0:
            proceeds = position * price
            profit   = proceeds - (position * entry_price)
            if profit > 0:
                wins += 1
            else:
                losses += 1
            capital += proceeds
            trade_log.append({
                "date": str(df["Date"].iloc[i])[:10],
                "action": "SELL",
                "price": round(price, 2),
                "shares": position,
                "profit": round(profit, 2),
            })
            position = 0

        current_value = capital + (position * price if position > 0 else 0)
        equity.append(round(current_value, 2))

    # Close any open position at end
    if position > 0:
        final_price = float(close.iloc[-1])
        capital += position * final_price
        equity[-1] = round(capital, 2)

    # Buy-and-hold comparison
    start_price = float(close.iloc[0])
    end_price   = float(close.iloc[-1])
    buyhold_return = round(((end_price - start_price) / start_price) * 100, 2)

    # Strategy return
    strategy_return = round(((equity[-1] - initial_capital) / initial_capital) * 100, 2)

    # Win rate
    total_trades = wins + losses
    win_rate = round((wins / total_trades * 100) if total_trades > 0 else 0, 1)

    # Drawdown & Sharpe of equity curve
    eq_series = pd.Series(equity)
    eq_returns = eq_series.pct_change().dropna()
    max_dd = _series_drawdown(eq_series)
    sharpe = round(
        float(np.sqrt(252) * eq_returns.mean() / eq_returns.std()) if eq_returns.std() > 0 else 0.0,
        2,
    )

    # Build chart series (subsample to 100 points for performance)
    dates = df["Date"].dt.strftime("%Y-%m-%d").tolist()
    step  = max(1, len(equity) // 100)
    chart_equity    = equity[::step]
    chart_dates     = dates[::step]
    chart_buyhold   = [round(initial_capital * (close.iloc[i] / start_price), 2)
                       for i in range(0, len(close), step)]

    # Align lengths
    min_len = min(len(chart_dates), len(chart_equity), len(chart_buyhold))

    return {
        "ticker":           ticker.upper(),
        "strategy_return":  strategy_return,
        "buyhold_return":   buyhold_return,
        "outperformance":   round(strategy_return - buyhold_return, 2),
        "win_rate":         win_rate,
        "total_trades":     total_trades,
        "wins":             wins,
        "losses":           losses,
        "max_drawdown":     max_dd,
        "sharpe_ratio":     sharpe,
        "initial_capital":  initial_capital,
        "final_capital":    round(equity[-1], 2),
        "equity_curve": {
            "dates":    chart_dates[:min_len],
            "strategy": chart_equity[:min_len],
            "buyhold":  chart_buyhold[:min_len],
        },
        "signals": trade_log[:50],  # cap at 50 for API response
        "period": {
            "start": str(df["Date"].iloc[0])[:10],
            "end":   str(df["Date"].iloc[-1])[:10],
        },
    }


def _series_drawdown(equity: pd.Series) -> float:
    peak = equity.cummax()
    dd   = ((equity - peak) / peak * 100).min()
    return round(float(dd), 2)


def _empty_backtest() -> Dict[str, Any]:
    return {
        "ticker": "", "strategy_return": 0, "buyhold_return": 0,
        "outperformance": 0, "win_rate": 0, "total_trades": 0,
        "wins": 0, "losses": 0, "max_drawdown": 0, "sharpe_ratio": 0,
        "initial_capital": 100000, "final_capital": 100000,
        "equity_curve": {"dates": [], "strategy": [], "buyhold": []},
        "signals": [], "period": {},
    }
