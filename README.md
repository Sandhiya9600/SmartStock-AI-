# Smart Stock Decision System (StockSense AI)

An AI-powered stock analysis and decision-support platform focused on Indian (NSE) stocks. This is a production-quality, full-stack application built with **React (Vite) + Tailwind CSS** on the frontend, and **FastAPI + SQLite + SQLAlchemy + scikit-learn** on the backend.

---

## Features

1. **Explainable AI (XAI) Recommendation Engine:**
   - Combines technical indicator rules, sentiment analysis, and machine learning predictions using a weighted voting system.
   - Generates dynamic, context-specific plain English explanations (no static templates).
   - Generates What-If scenarios predicting how adjustments in indicators would shift recommendations.

2. **Machine Learning Direction Predictor:**
   - Trains a Random Forest Classifier per stock using historical technical indicators.
   - Predicts next-day price movement (UP/DOWN) with confidence percentages.
   - Features dynamic training and local caching of trained models.

3. **Advanced Charts & Technical Indicators:**
   - Interactive price chart (Area Chart) with 5-day and 20-day Moving Average (MA) overlays.
   - Detailed RSI (Relative Strength Index) line chart and MACD (Moving Average Convergence Divergence) histogram bar chart.
   - Calculations for Pivot Support/Resistance levels (Pivot, S1, S2, R1, R2).

4. **Bilingual AI Assistant:**
   - Supports natural language stock analysis queries in **English**, **Tamil (தமிழ்)**, and **Hindi (हिंदी)**.
   - Automatically detects input language and translates response content dynamically.

5. **Strategy Backtester:**
   - Replays AI signals over custom date ranges.
   - Measures win rates, total trades, drawdown, and Sharpe ratio.
   - Compares the AI strategy's equity curve against a simple buy-and-hold benchmark.

6. **Portfolio Tracker & Watchlists:**
   - Track active stock holdings with automatic average cost basis, current market value, and real-time P&L.
   - Sector-wise allocation breakdown in a visual donut chart.

7. **In-App Price Alerts:**
   - Set custom target price levels (above or below).
   - Monitored by a background task which triggers notifications upon target crossover.

---

## Tech Stack

* **Frontend:** React (Vite), Tailwind CSS v4, Recharts, Axios, Lucide React, React Hot Toast
* **Backend:** Python 3.8+, FastAPI, SQLAlchemy (ORM), yfinance, scikit-learn, TextBlob, VADER, APScheduler, deep-translator, langdetect
* **Database:** SQLite (SQLAlchemy)

---

## Setup & Running Instructions

### Prerequisites
* Python 3.8 or higher installed.
* Node.js (v16 or higher) and npm installed.

---

### Step 1: Backend Setup
1. Open a terminal and navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Install the Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Run the FastAPI development server:
   ```bash
   python -m uvicorn app.main:app --reload --port 8000
   ```
   *Note: On first startup, the application will download about 1 year of historical data for the supported NSE stocks. This process may take 30 to 60 seconds.*
   *API Swagger documentation will be available at: [http://localhost:8000/docs](http://localhost:8000/docs)*

---

### Step 2: Frontend Setup
1. Open a new terminal and navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```
2. Install Node packages:
   ```bash
   npm install
   ```
3. Run the Vite React development server:
   ```bash
   npm run dev
   ```
4. Access the web application in your browser at: [http://localhost:5173](http://localhost:5173)

---

## Demo Credentials
* You can sign up with any email and password (minimum 6 characters) to create a new local account.
* SQLite stores all user profiles, portfolio holdings, alerts, and watchlist selections locally.
