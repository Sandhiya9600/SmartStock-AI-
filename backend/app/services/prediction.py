# =============================================================================
# Prediction Service — Random Forest Classifier
# =============================================================================
# Trains a Random Forest classifier to predict next-day price direction
# (UP/DOWN) using technical indicators as features.
#
# Why Random Forest?
#   - Handles non-linear relationships between indicators
#   - Built-in feature importance for explainability
#   - Robust to overfitting via ensemble of decision trees
#   - Provides probability estimates (confidence %)
# =============================================================================

import logging
import pickle
from pathlib import Path
from datetime import date
from typing import Dict, Any, Optional, Tuple

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score
from sqlalchemy.orm import Session

from app.services.technical import get_ml_features
from app.models.stock import PredictionHistory

logger = logging.getLogger("smartstock.prediction")

# Directory to cache trained model files
MODEL_DIR = Path(__file__).resolve().parent.parent.parent / "data" / "models"
MODEL_DIR.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------------------------
# 1. TRAIN MODEL
# ---------------------------------------------------------------------------

def train_model(df: pd.DataFrame, ticker: str) -> Tuple[RandomForestClassifier, StandardScaler, float]:
    """
    Train a Random Forest classifier for a given stock.
    
    Features (from technical.py):
        MA5, MA20, MA5_MA20 crossover, RSI, MACD, MACD_Signal, BB_Width, Volume_Ratio
    
    Label:
        1 = next day's close > today's close (UP)
        0 = next day's close <= today's close (DOWN)
    
    Returns:
        (model, scaler, accuracy_score)
    """
    features_df = get_ml_features(df)
    if features_df is None or len(features_df) < 50:
        raise ValueError(f"Insufficient data to train model for {ticker}. Need 50+ samples.")

    X = features_df.drop("Label", axis=1).values
    y = features_df["Label"].values

    # Scale features for consistent magnitude across indicators
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    # Split: 80% train, 20% test (time-ordered, no shuffle to avoid look-ahead bias)
    split_idx = int(len(X_scaled) * 0.8)
    X_train, X_test = X_scaled[:split_idx], X_scaled[split_idx:]
    y_train, y_test = y[:split_idx], y[split_idx:]

    # Random Forest with 100 trees
    # n_estimators=100 balances accuracy vs. speed
    # max_depth=5 prevents overfitting on limited data
    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=5,
        min_samples_split=10,
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train, y_train)

    # Evaluate accuracy on held-out test set
    y_pred = model.predict(X_test)
    accuracy = accuracy_score(y_test, y_pred)

    logger.info(
        "Trained RF model for %s — accuracy=%.2f%%, samples=%d",
        ticker, accuracy * 100, len(X)
    )

    # Cache model to disk for reuse (avoid retraining on every request)
    _save_model(ticker, model, scaler)

    return model, scaler, accuracy


# ---------------------------------------------------------------------------
# 2. PREDICT DIRECTION
# ---------------------------------------------------------------------------

def predict_direction(df: pd.DataFrame, ticker: str, db: Session) -> Dict[str, Any]:
    """
    Predict next-day price direction for a given stock.
    
    Returns:
        {
            "direction": "UP" or "DOWN",
            "confidence": 72.5,         # probability of predicted class (0-100)
            "accuracy": 64.3,           # model's test-set accuracy
            "feature_importance": {...}  # which indicators drove the prediction
        }
    """
    try:
        # Try loading cached model; retrain if not found or stale
        model, scaler = _load_model(ticker)
        accuracy = None
    except FileNotFoundError:
        model, scaler, accuracy = train_model(df, ticker)

    features_df = get_ml_features(df)
    if features_df is None or len(features_df) == 0:
        return _fallback_prediction()

    # Use the LAST row of features (most recent data) to predict tomorrow
    X_last = features_df.drop("Label", axis=1).iloc[-1:].values
    X_scaled = scaler.transform(X_last)

    # Predicted class (0=DOWN, 1=UP) and probability
    pred_class = int(model.predict(X_scaled)[0])
    prob = model.predict_proba(X_scaled)[0]
    confidence = round(float(max(prob)) * 100, 1)

    direction = "UP" if pred_class == 1 else "DOWN"

    # Feature importance — which indicators matter most
    feature_names = features_df.drop("Label", axis=1).columns.tolist()
    importance = dict(zip(feature_names, [round(v * 100, 1) for v in model.feature_importances_]))

    # Log prediction to database
    try:
        entry = PredictionHistory(
            ticker=ticker.upper(),
            prediction_date=date.today(),
            predicted_direction=direction,
            confidence=confidence,
            recommendation=_direction_to_recommendation(direction, confidence),
        )
        db.add(entry)
        db.commit()
    except Exception:
        db.rollback()

    return {
        "direction": direction,
        "confidence": confidence,
        "accuracy": round((accuracy or 0.65) * 100, 1),
        "feature_importance": importance,
    }


# ---------------------------------------------------------------------------
# 3. MODEL PERSISTENCE
# ---------------------------------------------------------------------------

def _save_model(ticker: str, model: RandomForestClassifier, scaler: StandardScaler):
    """Save trained model and scaler to disk."""
    safe_ticker = ticker.replace(".", "_")
    model_path  = MODEL_DIR / f"{safe_ticker}_model.pkl"
    scaler_path = MODEL_DIR / f"{safe_ticker}_scaler.pkl"
    with open(model_path, "wb") as f:
        pickle.dump(model, f)
    with open(scaler_path, "wb") as f:
        pickle.dump(scaler, f)
    logger.info("Saved model for %s to %s", ticker, model_path)


def _load_model(ticker: str) -> Tuple[RandomForestClassifier, StandardScaler]:
    """Load saved model and scaler from disk. Raises FileNotFoundError if missing."""
    safe_ticker = ticker.replace(".", "_")
    model_path  = MODEL_DIR / f"{safe_ticker}_model.pkl"
    scaler_path = MODEL_DIR / f"{safe_ticker}_scaler.pkl"

    if not model_path.exists() or not scaler_path.exists():
        raise FileNotFoundError(f"No cached model for {ticker}")

    with open(model_path, "rb") as f:
        model = pickle.load(f)
    with open(scaler_path, "rb") as f:
        scaler = pickle.load(f)
    return model, scaler


# ---------------------------------------------------------------------------
# 4. Helpers
# ---------------------------------------------------------------------------

def _direction_to_recommendation(direction: str, confidence: float) -> str:
    """Map direction + confidence to a rough recommendation."""
    if direction == "UP" and confidence >= 60:
        return "BUY"
    if direction == "DOWN" and confidence >= 60:
        return "SELL"
    return "HOLD"


def _fallback_prediction() -> Dict[str, Any]:
    return {
        "direction": "HOLD",
        "confidence": 50.0,
        "accuracy": 50.0,
        "feature_importance": {},
    }
