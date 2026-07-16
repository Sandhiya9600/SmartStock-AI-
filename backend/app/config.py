# =============================================================================
# Smart Stock Decision System — Central Configuration
# =============================================================================
# All application settings, constants, and supported stock definitions.
# Uses pydantic-settings for type-safe env var loading.
# =============================================================================

import os
from pathlib import Path
from pydantic_settings import BaseSettings
from dotenv import load_dotenv

# Load .env from the backend directory
load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), '..', '.env'))


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # JWT Authentication
    SECRET_KEY: str = "smartstock-secret-key-change-in-production-2026"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRY_MINUTES: int = 1440  # 24 hours
    
    # Database
    DATABASE_URL: str = "sqlite:///./data/smartstock.db"
    
    # News API (optional)
    NEWS_API_KEY: str = ""
    
    # Server
    HOST: str = "127.0.0.1"
    PORT: int = 8000
    DEBUG: bool = True
    
    class Config:
        env_file = ".env"
        extra = "allow"


# Singleton settings instance
settings = Settings()

# ---------------------------------------------------------------------------
# Project Paths
# ---------------------------------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent.parent  # backend/
DATA_DIR = BASE_DIR / "data"
LOG_DIR = BASE_DIR / "logs"

# Ensure directories exist
for _dir in (DATA_DIR, LOG_DIR):
    _dir.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# Supported NSE Stocks (~20 Nifty 50 subset)
# ---------------------------------------------------------------------------
# Each entry maps a Yahoo Finance ticker to company metadata.
# These tickers use the .NS suffix for NSE (National Stock Exchange of India).
# ---------------------------------------------------------------------------

SUPPORTED_STOCKS = {
    "TCS.NS": {
        "name": "Tata Consultancy Services",
        "sector": "Technology",
        "industry": "IT Services & Consulting",
        "description": "India's largest IT services company and a global leader in consulting and digital solutions."
    },
    "RELIANCE.NS": {
        "name": "Reliance Industries",
        "sector": "Energy & Conglomerate",
        "industry": "Oil & Gas / Telecom / Retail",
        "description": "India's largest private sector company with diversified businesses spanning energy, telecom (Jio), and retail."
    },
    "HDFCBANK.NS": {
        "name": "HDFC Bank",
        "sector": "Financial Services",
        "industry": "Private Banking",
        "description": "India's largest private sector bank by market capitalization."
    },
    "INFY.NS": {
        "name": "Infosys",
        "sector": "Technology",
        "industry": "IT Services & Consulting",
        "description": "A global leader in next-generation digital services and consulting."
    },
    "ICICIBANK.NS": {
        "name": "ICICI Bank",
        "sector": "Financial Services",
        "industry": "Private Banking",
        "description": "A major Indian multinational bank offering retail, corporate, and investment banking."
    },
    "SBIN.NS": {
        "name": "State Bank of India",
        "sector": "Financial Services",
        "industry": "Public Banking",
        "description": "India's largest public sector bank with the widest branch network."
    },
    "BHARTIARTL.NS": {
        "name": "Bharti Airtel",
        "sector": "Communication Services",
        "industry": "Telecom Services",
        "description": "A leading global telecommunications company operating across Asia and Africa."
    },
    "LT.NS": {
        "name": "Larsen & Toubro",
        "sector": "Industrials",
        "industry": "Engineering & Construction",
        "description": "Indian multinational conglomerate in engineering, construction, and financial services."
    },
    "AXISBANK.NS": {
        "name": "Axis Bank",
        "sector": "Financial Services",
        "industry": "Private Banking",
        "description": "India's third-largest private sector bank by total assets."
    },
    "KOTAKBANK.NS": {
        "name": "Kotak Mahindra Bank",
        "sector": "Financial Services",
        "industry": "Private Banking",
        "description": "Indian banking and financial services company headquartered in Mumbai."
    },
    "TATAMOTORS.NS": {
        "name": "Tata Motors",
        "sector": "Automobile",
        "industry": "Auto Manufacturing",
        "description": "A leading global automobile manufacturer and owner of Jaguar Land Rover."
    },
    "WIPRO.NS": {
        "name": "Wipro",
        "sector": "Technology",
        "industry": "IT Services & Consulting",
        "description": "A leading global IT, consulting, and business process services company."
    },
    "MARUTI.NS": {
        "name": "Maruti Suzuki India",
        "sector": "Automobile",
        "industry": "Auto Manufacturing",
        "description": "India's largest passenger car manufacturer, subsidiary of Suzuki Motor Corporation."
    },
    "TITAN.NS": {
        "name": "Titan Company",
        "sector": "Consumer Goods",
        "industry": "Jewelry & Watches",
        "description": "India's leading lifestyle company known for Tanishq jewelry and Titan watches."
    },
    "SUNPHARMA.NS": {
        "name": "Sun Pharmaceutical",
        "sector": "Healthcare",
        "industry": "Pharmaceuticals",
        "description": "India's largest and the world's fourth-largest specialty generic pharma company."
    },
    "HCLTECH.NS": {
        "name": "HCL Technologies",
        "sector": "Technology",
        "industry": "IT Services & Consulting",
        "description": "A leading global IT services company known for engineering and R&D services."
    },
    "BAJFINANCE.NS": {
        "name": "Bajaj Finance",
        "sector": "Financial Services",
        "industry": "NBFC / Consumer Finance",
        "description": "India's largest non-banking financial company (NBFC) by market cap."
    },
    "NESTLEIND.NS": {
        "name": "Nestle India",
        "sector": "Consumer Goods",
        "industry": "Food & Beverages",
        "description": "Indian subsidiary of Nestle S.A., known for Maggi noodles and dairy products."
    },
    "POWERGRID.NS": {
        "name": "Power Grid Corporation",
        "sector": "Utilities",
        "industry": "Electric Utilities",
        "description": "India's central transmission utility, operating the largest power transmission network."
    },
    "ADANIENT.NS": {
        "name": "Adani Enterprises",
        "sector": "Conglomerate",
        "industry": "Diversified",
        "description": "The flagship company of the Adani Group with businesses in mining, solar, and infrastructure."
    },
}

# List of all supported ticker symbols
STOCK_TICKERS = list(SUPPORTED_STOCKS.keys())


def normalize_ticker(ticker: str) -> str:
    """Normalize ticker string by converting to uppercase, stripping, and appending .NS if missing and supported."""
    if not ticker:
        return ""
    t = ticker.upper().strip()
    if not t.endswith(".NS"):
        ns_ticker = f"{t}.NS"
        if ns_ticker in SUPPORTED_STOCKS:
            return ns_ticker
    return t
