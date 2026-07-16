# =============================================================================
# Sentiment Analysis Service — TextBlob + VADER
# =============================================================================
# Analyzes news headlines to produce a sentiment score for each stock.
# Uses both TextBlob (lexicon-based) and VADER (social-media tuned) and
# averages the scores for more robust results.
# =============================================================================

import logging
from typing import List, Dict, Any

logger = logging.getLogger("smartstock.sentiment")

# Auto-download NLTK data required by TextBlob
import nltk
import ssl
try:
    _create_unverified = ssl._create_unverified_context
except AttributeError:
    pass
else:
    ssl._create_default_https_context = _create_unverified

for _corpus in ("punkt", "brown", "averaged_perceptron_tagger",
                "movie_reviews", "punkt_tab", "averaged_perceptron_tagger_eng"):
    try:
        nltk.download(_corpus, quiet=True)
    except Exception:
        pass

from textblob import TextBlob
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

vader = SentimentIntensityAnalyzer()


def analyze_sentiment(articles: List[Dict[str, str]]) -> Dict[str, Any]:
    """
    Run sentiment analysis on a list of news article dicts.
    
    Each article must have a 'title' key. The function combines:
        - TextBlob polarity (lexicon-based NLP)
        - VADER compound score (tuned for short news text)
    
    Returns:
        {
            "overall":       "Positive" | "Neutral" | "Negative",
            "confidence":    72.5,      # 0–100
            "avg_polarity":  0.25,      # -1.0 to +1.0
            "positive_pct":  60,
            "neutral_pct":   25,
            "negative_pct":  15,
            "mood":          "Optimistic",
            "details":       [{ title, polarity, label, vader_compound }, ...]
        }
    """
    if not articles:
        return _empty_result()

    details = []
    pos = neg = neu = 0
    polarity_sum = 0.0

    for art in articles:
        title = art.get("title", "").strip()
        if not title:
            continue

        # TextBlob polarity: -1 (very negative) to +1 (very positive)
        tb_polarity = TextBlob(title).sentiment.polarity

        # VADER compound: -1 to +1 (better for financial news headlines)
        vader_scores = vader.polarity_scores(title)
        vader_compound = vader_scores["compound"]

        # Average the two scores for balanced result
        avg_polarity = (tb_polarity + vader_compound) / 2.0
        label = _classify(avg_polarity)

        if label == "Positive":
            pos += 1
        elif label == "Negative":
            neg += 1
        else:
            neu += 1

        polarity_sum += avg_polarity
        details.append({
            "title":          title,
            "polarity":       round(avg_polarity, 4),
            "textblob_score": round(tb_polarity, 4),
            "vader_compound": round(vader_compound, 4),
            "label":          label,
        })

    total = pos + neg + neu
    if total == 0:
        return _empty_result()

    avg_polarity  = polarity_sum / total
    overall       = _classify(avg_polarity)
    # Confidence: scaled from polarity magnitude + article count factor
    confidence    = min(round(abs(avg_polarity) * 100 + 50, 1), 100.0)

    logger.info(
        "Sentiment for %d articles: %s (polarity=%.3f, conf=%.1f%%)",
        total, overall, avg_polarity, confidence,
    )

    return {
        "overall":      overall,
        "confidence":   confidence,
        "avg_polarity": round(avg_polarity, 4),
        "positive_pct": round(pos / total * 100),
        "neutral_pct":  round(neu / total * 100),
        "negative_pct": round(neg / total * 100),
        "mood":         _mood_label(avg_polarity),
        "total_articles": total,
        "details":      details,
    }


def _classify(polarity: float) -> str:
    if polarity >  0.08:
        return "Positive"
    if polarity < -0.08:
        return "Negative"
    return "Neutral"


def _mood_label(avg_polarity: float) -> str:
    if avg_polarity >  0.3:  return "Very Optimistic"
    if avg_polarity >  0.08: return "Optimistic"
    if avg_polarity > -0.08: return "Neutral"
    if avg_polarity > -0.3:  return "Cautious"
    return "Pessimistic"


def _empty_result() -> Dict[str, Any]:
    return {
        "overall": "Neutral", "confidence": 50.0, "avg_polarity": 0.0,
        "positive_pct": 0, "neutral_pct": 100, "negative_pct": 0,
        "mood": "No Data", "total_articles": 0, "details": [],
    }
