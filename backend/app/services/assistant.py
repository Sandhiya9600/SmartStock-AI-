# =============================================================================
# Bilingual Assistant Service — English, Tamil, Hindi
# =============================================================================
# Processes natural language stock queries in English, Tamil, or Hindi.
# Steps:
#   1. Detect the input language using langdetect
#   2. Parse the ticker from the question
#   3. Generate the recommendation response in English
#   4. Translate back to the detected language using deep-translator
# =============================================================================

import logging
import re
from typing import Dict, Any, Optional

logger = logging.getLogger("smartstock.assistant")

# Language detection
try:
    from langdetect import detect, LangDetectException
    LANGDETECT_AVAILABLE = True
except ImportError:
    LANGDETECT_AVAILABLE = False
    logger.warning("langdetect not installed — defaulting to English")

# Translation
try:
    from deep_translator import GoogleTranslator
    TRANSLATOR_AVAILABLE = True
except ImportError:
    TRANSLATOR_AVAILABLE = False
    logger.warning("deep-translator not installed — responses will be in English only")

from app.config import SUPPORTED_STOCKS

# Language code map for deep-translator
LANG_MAP = {
    "en": "english",
    "ta": "tamil",
    "hi": "hindi",
}

# Greeting phrases per language
GREETINGS = {
    "en": "Hello! I'm the StockSense AI assistant.",
    "ta": "வணக்கம்! நான் StockSense AI உதவியாளர்.",
    "hi": "नमस्ते! मैं StockSense AI सहायक हूं।",
}


def process_query(
    query: str,
    recommendation_data: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Process a natural language stock query and return a bilingual response.
    
    Parameters:
        query:               User's question (English, Tamil, or Hindi)
        recommendation_data: Pre-fetched recommendation dict (optional)
    
    Returns:
        {
            "detected_language":  "en" | "ta" | "hi",
            "ticker_found":       "TCS.NS",
            "response":           "Recommendation is BUY for TCS..." (translated),
            "response_english":   "Recommendation is BUY for TCS..." (always English)
        }
    """
    query = query.strip()
    if not query:
        return _error_response("Please type a question about a stock.")

    # 1. Detect language
    detected_lang = _detect_language(query)

    # 2. Find ticker in the query
    ticker = _extract_ticker(query)

    # 3. Build response in English
    if ticker and recommendation_data:
        response_en = _format_recommendation_response(ticker, recommendation_data)
    elif ticker:
        response_en = (
            f"I can see you're asking about {ticker.replace('.NS', '')}. "
            f"Please wait while I fetch the latest analysis for this stock."
        )
    else:
        response_en = (
            "I couldn't identify a specific stock in your question. "
            "Try asking: 'Should I buy TCS today?' or 'What is the recommendation for HDFC Bank?'"
        )

    # 4. Translate to detected language
    response_translated = _translate(response_en, detected_lang)

    return {
        "detected_language":  detected_lang,
        "ticker_found":       ticker,
        "response":           response_translated,
        "response_english":   response_en,
    }


def _detect_language(text: str) -> str:
    """Detect language code (en/ta/hi) using langdetect."""
    if not LANGDETECT_AVAILABLE:
        return "en"
    try:
        lang = detect(text)
        # langdetect sometimes returns 'zh-cn' for Tamil — normalize
        if lang in ("ta",):
            return "ta"
        if lang in ("hi", "mr", "ne"):
            return "hi"
        return "en"
    except Exception:
        return "en"


def _extract_ticker(query: str) -> Optional[str]:
    """
    Extract a stock ticker from the user's query.
    Matches:
        - Direct ticker: TCS, RELIANCE, HDFCBANK
        - Company name: Tata Consultancy, HDFC Bank
        - With .NS suffix: TCS.NS
    """
    query_upper = query.upper()

    # 1. Direct match with .NS
    for ticker in SUPPORTED_STOCKS:
        if ticker.replace(".NS", "") in query_upper or ticker in query_upper:
            return ticker

    # 2. Company name matching
    for ticker, info in SUPPORTED_STOCKS.items():
        name = info["name"].upper()
        # Check if any significant word from the company name appears
        words = [w for w in name.split() if len(w) > 3]
        for word in words:
            if word in query_upper:
                return ticker

    return None


def _format_recommendation_response(ticker: str, rec: Dict[str, Any]) -> str:
    """Build a friendly English response from recommendation data."""
    name         = SUPPORTED_STOCKS.get(ticker, {}).get("name", ticker)
    reco         = rec.get("recommendation", "HOLD")
    confidence   = rec.get("confidence", 50.0)
    explanation  = rec.get("explanation", "")
    risk_level   = rec.get("risk_level", "Medium Risk")

    emoji = {"BUY": "📈", "SELL": "📉", "HOLD": "⏸️"}.get(reco, "📊")
    color = {"BUY": "positive", "SELL": "negative", "HOLD": "neutral"}.get(reco, "neutral")

    response = (
        f"{emoji} {name} ({ticker})\n\n"
        f"Recommendation: {reco} (Confidence: {confidence:.0f}%)\n\n"
        f"{explanation}\n\n"
        f"Risk Level: {risk_level}\n\n"
        f"⚠️ Disclaimer: This is for educational purposes only — not financial advice."
    )
    return response


def _translate(text: str, target_lang: str) -> str:
    """Translate text to the target language using Google Translate."""
    if not TRANSLATOR_AVAILABLE or target_lang == "en":
        return text

    lang_code = {"ta": "ta", "hi": "hi"}.get(target_lang, "en")
    try:
        translated = GoogleTranslator(source="en", target=lang_code).translate(text)
        return translated or text
    except Exception as e:
        logger.warning("Translation failed: %s — returning English", e)
        return text


def _error_response(message: str) -> Dict[str, Any]:
    return {
        "detected_language": "en",
        "ticker_found": None,
        "response": message,
        "response_english": message,
    }
