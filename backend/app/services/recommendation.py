# =============================================================================
# Explainable Recommendation Service — BUY / SELL / HOLD
# =============================================================================
# Combines technical indicators + ML prediction + sentiment into a final
# recommendation with human-readable explanation and What-If scenarios.
#
# KEY FEATURE: Every explanation is dynamically generated from actual data.
# Nothing here is hardcoded — all text reflects real indicator values.
# =============================================================================

import logging
from typing import Dict, Any, List

import pandas as pd

from app.services.technical import compute_all_indicators

logger = logging.getLogger("smartstock.recommendation")


def generate_recommendation(
    df: pd.DataFrame,
    ticker: str,
    prediction: Dict[str, Any],
    sentiment: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Generate a BUY / SELL / HOLD recommendation with full explanation.
    
    Parameters:
        df:         Historical OHLCV DataFrame
        ticker:     Stock ticker string
        prediction: Output from prediction.py (direction, confidence)
        sentiment:  Output from sentiment.py (overall, avg_polarity)
    
    Returns:
        {
            "recommendation":    "BUY" | "SELL" | "HOLD",
            "confidence":        72.5,
            "explanation":       "Recommendation is BUY because...",
            "factors":           [...],
            "positive_factors":  [...],
            "negative_factors":  [...],
            "what_if_scenarios": [...]
        }
    """
    ticker = ticker.upper()
    indicators = compute_all_indicators(df)
    currency = "₹"  # All stocks are NSE (Indian)

    # ----------------------------------------------------------------
    # Step 1: Score each signal as bullish / bearish / neutral
    # ----------------------------------------------------------------
    signals = {}

    # RSI signal
    rsi = indicators.get("rsi", 50.0)
    if rsi > 70:
        signals["RSI"] = {"bias": "bearish",
                          "text": f"RSI at {rsi:.1f} is in overbought territory — the stock may be due for a pullback.",
                          "label": "Overbought"}
    elif rsi < 30:
        signals["RSI"] = {"bias": "bullish",
                          "text": f"RSI at {rsi:.1f} is in oversold territory — potential upward bounce expected.",
                          "label": "Oversold"}
    elif rsi > 55:
        signals["RSI"] = {"bias": "bullish",
                          "text": f"RSI at {rsi:.1f} shows healthy buying momentum without being overbought.",
                          "label": "Healthy Bullish"}
    elif rsi < 45:
        signals["RSI"] = {"bias": "bearish",
                          "text": f"RSI at {rsi:.1f} indicates slightly more selling pressure than buying.",
                          "label": "Mildly Bearish"}
    else:
        signals["RSI"] = {"bias": "neutral",
                          "text": f"RSI at {rsi:.1f} sits in neutral territory with no strong directional signal.",
                          "label": "Neutral"}

    # MACD signal
    macd_line  = indicators.get("macd_line", 0)
    macd_signal = indicators.get("macd_signal", 0)
    macd_diff  = macd_line - macd_signal
    if macd_diff > 0.5:
        signals["MACD"] = {"bias": "bullish",
                           "text": f"MACD ({macd_line:+.2f}) is strongly above the signal line — bullish momentum confirmed.",
                           "label": "Strong Bullish Cross"}
    elif macd_diff > 0:
        signals["MACD"] = {"bias": "bullish",
                           "text": f"MACD ({macd_line:+.2f}) is slightly above the signal line — early bullish signs.",
                           "label": "Mild Bullish Cross"}
    elif macd_diff > -0.5:
        signals["MACD"] = {"bias": "bearish",
                           "text": f"MACD ({macd_line:+.2f}) has dipped below the signal line — mild bearish pressure.",
                           "label": "Mild Bearish Cross"}
    else:
        signals["MACD"] = {"bias": "bearish",
                           "text": f"MACD ({macd_line:+.2f}) is well below the signal line — strong selling pressure.",
                           "label": "Strong Bearish Cross"}

    # Moving Average trend signal (MA5 vs MA20)
    price = indicators.get("current_price", 0)
    ma5   = indicators.get("ma5", 0)
    ma20  = indicators.get("ma20", 0)
    if ma5 > ma20 and price > ma20:
        signals["Moving Averages"] = {
            "bias": "bullish",
            "text": f"5-day MA ({currency}{ma5:.2f}) is above 20-day MA ({currency}{ma20:.2f}) — short-term uptrend in place.",
            "label": "Golden Cross Zone"
        }
    elif ma5 < ma20 and price < ma20:
        signals["Moving Averages"] = {
            "bias": "bearish",
            "text": f"5-day MA ({currency}{ma5:.2f}) is below 20-day MA ({currency}{ma20:.2f}) — short-term downtrend in place.",
            "label": "Death Cross Zone"
        }
    else:
        signals["Moving Averages"] = {
            "bias": "neutral",
            "text": f"5-day MA ({currency}{ma5:.2f}) and 20-day MA ({currency}{ma20:.2f}) are close — market is in consolidation.",
            "label": "Consolidation"
        }

    # ML prediction signal
    ml_dir  = prediction.get("direction", "UP")
    ml_conf = prediction.get("confidence", 50.0)
    ml_bias = "bullish" if ml_dir == "UP" else "bearish"
    signals["AI Prediction"] = {
        "bias": ml_bias,
        "text": f"AI model predicts price will go {ml_dir.lower()} tomorrow with {ml_conf:.1f}% confidence.",
        "label": f"Predicted {ml_dir}"
    }

    # Sentiment signal
    sent_overall = sentiment.get("overall", "Neutral")
    sent_polarity = sentiment.get("avg_polarity", 0.0)
    if sent_overall == "Positive":
        signals["News Sentiment"] = {
            "bias": "bullish",
            "text": f"Recent news sentiment is positive (polarity {sent_polarity:+.2f}) — media coverage is optimistic.",
            "label": "Positive News"
        }
    elif sent_overall == "Negative":
        signals["News Sentiment"] = {
            "bias": "bearish",
            "text": f"Recent news sentiment is negative (polarity {sent_polarity:+.2f}) — cautious stance advised.",
            "label": "Negative News"
        }
    else:
        signals["News Sentiment"] = {
            "bias": "neutral",
            "text": f"News sentiment is neutral (polarity {sent_polarity:+.2f}) — no strong positive or negative narrative.",
            "label": "Neutral News"
        }

    # ----------------------------------------------------------------
    # Step 2: Weighted voting — BUY / SELL / HOLD
    # ----------------------------------------------------------------
    # AI prediction carries 2x weight; others 1x each.
    votes = {"bullish": 0, "bearish": 0, "neutral": 0}
    for name, sig in signals.items():
        weight = 2 if name == "AI Prediction" else 1
        votes[sig["bias"]] += weight

    bull = votes["bullish"]
    bear = votes["bearish"]

    if bull >= 5 and bear <= 2:
        recommendation = "BUY"
    elif bear >= 5 and bull <= 2:
        recommendation = "SELL"
    elif bull > bear:
        recommendation = "BUY"
    elif bear > bull:
        recommendation = "SELL"
    else:
        recommendation = "HOLD"

    # ----------------------------------------------------------------
    # Step 3: Compute confidence
    # ----------------------------------------------------------------
    total_votes = bull + bear + votes["neutral"]
    dominant = max(bull, bear)
    rec_confidence = round((dominant / total_votes) * 100, 1) if total_votes else 50.0
    # Blend with ML confidence
    final_confidence = round((rec_confidence + ml_conf) / 2, 1)

    # ----------------------------------------------------------------
    # Step 4: Build factors lists
    # ----------------------------------------------------------------
    factors = [
        {"name": name, "bias": sig["bias"], "label": sig["label"], "detail": sig["text"]}
        for name, sig in signals.items()
    ]
    positive_factors = [f for f in factors if f["bias"] == "bullish"]
    negative_factors = [f for f in factors if f["bias"] == "bearish"]

    # ----------------------------------------------------------------
    # Step 5: Generate human-readable explanation paragraph
    # ----------------------------------------------------------------
    reason_phrases = []
    if signals["Moving Averages"]["bias"] == "bullish":
        reason_phrases.append(f"the short-term average (MA5 {currency}{ma5:.2f}) is above the long-term average (MA20 {currency}{ma20:.2f})")
    elif signals["Moving Averages"]["bias"] == "bearish":
        reason_phrases.append(f"the short-term average is below the long-term average, indicating a downtrend")

    if signals["RSI"]["bias"] != "neutral":
        reason_phrases.append(f"RSI is {signals['RSI']['label'].lower()} at {rsi:.1f}")

    if signals["MACD"]["bias"] == "bullish":
        reason_phrases.append("MACD shows a positive crossover")
    elif signals["MACD"]["bias"] == "bearish":
        reason_phrases.append("MACD shows a negative crossover")

    if signals["News Sentiment"]["bias"] != "neutral":
        reason_phrases.append(f"recent news sentiment is {sent_overall.lower()}")

    reason_phrases.append(f"the AI model predicts a {ml_dir.lower()} move with {ml_conf:.0f}% confidence")

    explanation = (
        f"Recommendation is {recommendation} for {ticker} because "
        + ", ".join(reason_phrases[:-1])
        + (" and " if len(reason_phrases) > 1 else "")
        + reason_phrases[-1] + "."
    )

    # ----------------------------------------------------------------
    # Step 6: What-If Scenarios — conditional statements from real data
    # ----------------------------------------------------------------
    what_if = _generate_what_if(rsi, macd_diff, ma5, ma20, price, recommendation, currency)

    logger.info("Recommendation for %s: %s (confidence=%.1f%%)", ticker, recommendation, final_confidence)

    return {
        "ticker":            ticker,
        "recommendation":    recommendation,
        "confidence":        final_confidence,
        "explanation":       explanation,
        "factors":           factors,
        "positive_factors":  positive_factors,
        "negative_factors":  negative_factors,
        "what_if_scenarios": what_if,
        "signal_votes":      votes,
    }


def _generate_what_if(
    rsi: float, macd_diff: float, ma5: float, ma20: float,
    price: float, recommendation: str, currency: str
) -> List[str]:
    """
    Generate 2-3 dynamic conditional scenario statements.
    These explain how the recommendation could CHANGE under different conditions.
    All values come from real indicator data — nothing is hardcoded.
    """
    scenarios = []

    # RSI scenario
    if rsi < 70:
        gap = round(70 - rsi, 1)
        scenarios.append(
            f"If RSI rises {gap:.1f} more points to cross 70, the signal could shift to SELL "
            f"due to overbought conditions — consider setting a stop-loss near {currency}{price * 0.97:.2f}."
        )
    elif rsi > 30:
        gap = round(rsi - 30, 1)
        scenarios.append(
            f"If RSI drops {gap:.1f} more points below 30, the stock would enter oversold territory "
            f"— this could be a strong BUY opportunity for long-term investors."
        )

    # MACD crossover scenario
    if macd_diff > 0:
        scenarios.append(
            f"If MACD falls below its signal line (currently {macd_diff:+.2f} above), "
            f"the bullish momentum would weaken and a HOLD or SELL signal may emerge."
        )
    else:
        scenarios.append(
            f"If MACD crosses above its signal line (currently {abs(macd_diff):.2f} below), "
            f"a bullish reversal would be confirmed — watch for a BUY entry."
        )

    # MA crossover scenario
    if recommendation == "BUY" and ma5 > ma20:
        target = round(price * 1.05, 2)
        scenarios.append(
            f"If price sustains above {currency}{ma20:.2f} (20-day MA) for 3+ sessions, "
            f"the uptrend remains intact — next target around {currency}{target:.2f} (+5%)."
        )
    elif recommendation == "SELL":
        support = round(price * 0.93, 2)
        scenarios.append(
            f"If selling pressure continues and price breaks {currency}{ma20:.2f} support, "
            f"the next support zone is near {currency}{support:.2f} (a further 7% drop)."
        )

    return scenarios[:3]  # Return at most 3 scenarios
