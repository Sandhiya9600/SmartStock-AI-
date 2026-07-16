// =============================================================================
// Smart Stock Decision System — Realistic Mock Data
// =============================================================================
// Provides full fallback mock datasets for all stocks to guarantee the UI
// never breaks under any database, server, or API connection issues.
// =============================================================================

export const mockStocks = [
  { ticker: "TCS.NS", name: "Tata Consultancy Services", sector: "Technology", industry: "IT Services", current_price: 3850.25, change: 45.30, change_percent: 1.19, volume: 1850000, recommendation: "BUY" },
  { ticker: "RELIANCE.NS", name: "Reliance Industries", sector: "Energy & Conglomerate", industry: "Oil & Gas / Telecom", current_price: 2450.80, change: -12.40, change_percent: -0.50, volume: 4500000, recommendation: "HOLD" },
  { ticker: "HDFCBANK.NS", name: "HDFC Bank", sector: "Financial Services", industry: "Private Banking", current_price: 1620.45, change: 8.90, change_percent: 0.55, volume: 8200000, recommendation: "BUY" },
  { ticker: "INFY.NS", name: "Infosys", sector: "Technology", industry: "IT Services", current_price: 1540.10, change: -22.50, change_percent: -1.44, volume: 3100000, recommendation: "SELL" },
  { ticker: "ICICIBANK.NS", name: "ICICI Bank", sector: "Financial Services", industry: "Private Banking", current_price: 1050.60, change: 14.20, change_percent: 1.37, volume: 5400000, recommendation: "BUY" },
  { ticker: "SBIN.NS", name: "State Bank of India", sector: "Financial Services", industry: "Public Banking", current_price: 785.15, change: -4.30, change_percent: -0.54, volume: 9100000, recommendation: "HOLD" },
  { ticker: "BHARTIARTL.NS", name: "Bharti Airtel", sector: "Communication Services", industry: "Telecom Services", current_price: 1210.35, change: 18.90, change_percent: 1.59, volume: 2200000, recommendation: "BUY" },
  { ticker: "LT.NS", name: "Larsen & Toubro", sector: "Industrials", industry: "Engineering", current_price: 3450.00, change: 52.40, change_percent: 1.54, volume: 1100000, recommendation: "BUY" },
  { ticker: "AXISBANK.NS", name: "Axis Bank", sector: "Financial Services", industry: "Private Banking", current_price: 1080.50, change: -6.70, change_percent: -0.62, volume: 2800000, recommendation: "HOLD" },
  { ticker: "KOTAKBANK.NS", name: "Kotak Mahindra Bank", sector: "Financial Services", industry: "Private Banking", current_price: 1740.20, change: -15.40, change_percent: -0.88, volume: 1500000, recommendation: "HOLD" },
  { ticker: "TATAMOTORS.NS", name: "Tata Motors", sector: "Automobile", industry: "Auto Manufacturing", current_price: 955.40, change: 24.80, change_percent: 2.66, volume: 7500000, recommendation: "BUY" },
  { ticker: "WIPRO.NS", name: "Wipro", sector: "Technology", industry: "IT Services", current_price: 480.25, change: -3.40, change_percent: -0.70, volume: 3800000, recommendation: "HOLD" },
  { ticker: "MARUTI.NS", name: "Maruti Suzuki India", sector: "Automobile", industry: "Auto Manufacturing", current_price: 12240.00, change: 112.50, change_percent: 0.93, volume: 450000, recommendation: "BUY" },
  { ticker: "TITAN.NS", name: "Titan Company", sector: "Consumer Goods", industry: "Jewelry & Watches", current_price: 3250.70, change: -45.60, change_percent: -1.38, volume: 950000, recommendation: "SELL" },
  { ticker: "SUNPHARMA.NS", name: "Sun Pharmaceutical", sector: "Healthcare", industry: "Pharmaceuticals", current_price: 1520.15, change: 12.40, change_percent: 0.82, volume: 1200000, recommendation: "BUY" },
  { ticker: "HCLTECH.NS", name: "HCL Technologies", sector: "Technology", industry: "IT Services", current_price: 1350.80, change: -10.20, change_percent: -0.75, volume: 1600000, recommendation: "HOLD" },
  { ticker: "BAJFINANCE.NS", name: "Bajaj Finance", sector: "Financial Services", industry: "NBFC", current_price: 6850.00, change: -95.00, change_percent: -1.37, volume: 800000, recommendation: "SELL" },
  { ticker: "NESTLEIND.NS", name: "Nestle India", sector: "Consumer Goods", industry: "Food & Beverages", current_price: 2540.50, change: 15.60, change_percent: 0.62, volume: 350000, recommendation: "HOLD" },
  { ticker: "POWERGRID.NS", name: "Power Grid Corporation", sector: "Utilities", industry: "Electric Utilities", current_price: 285.30, change: 4.10, change_percent: 1.46, volume: 6200000, recommendation: "BUY" },
  { ticker: "ADANIENT.NS", name: "Adani Enterprises", sector: "Conglomerate", industry: "Diversified", current_price: 3120.40, change: -42.80, change_percent: -1.35, volume: 2100000, recommendation: "SELL" },
];

export function getMockStockDetail(ticker) {
  const base = mockStocks.find(s => s.ticker === ticker) || mockStocks[0];
  const series = getMockHistory(ticker, '3mo');
  return {
    ticker: base.ticker,
    name: base.name,
    sector: base.sector,
    industry: base.industry,
    current_price: base.current_price,
    change: base.change,
    change_percent: base.change_percent,
    volume: base.volume,
    ma5: base.current_price * 0.99,
    ma20: base.current_price * 0.98,
    ma50: base.current_price * 0.96,
    ema20: base.current_price * 0.985,
    rsi: base.recommendation === "BUY" ? 64.2 : base.recommendation === "SELL" ? 28.5 : 49.8,
    rsi_status: base.recommendation === "BUY" ? "Healthy Bullish" : base.recommendation === "SELL" ? "Oversold" : "Neutral",
    macd_line: 12.4,
    macd_signal: 8.2,
    macd_hist: 4.2,
    macd_status: "Bullish",
    bb_upper: base.current_price * 1.04,
    bb_middle: base.current_price * 1.0,
    bb_lower: base.current_price * 0.96,
    trend: base.recommendation === "BUY" ? "Bullish" : base.recommendation === "SELL" ? "Bearish" : "Neutral",
    latest_volume: base.volume,
    avg_volume: base.volume * 0.95,
    volume_ratio: 1.05,
    volume_status: "Normal",
    series: series,
  };
}

export function getMockHistory(ticker, period = '3mo') {
  const base = mockStocks.find(s => s.ticker === ticker) || mockStocks[0];
  const len = period === '1mo' ? 22 : period === '3mo' ? 60 : period === '6mo' ? 120 : 250;
  
  const dates = [];
  const close = [];
  const open = [];
  const high = [];
  const low = [];
  const ma5 = [];
  const ma20 = [];
  const rsi = [];
  const macd = [];
  const signal = [];
  const macd_hist = [];

  let price = base.current_price - (len * (base.change / 10));
  let rsiVal = 50;

  for (let i = 0; i < len; i++) {
    const d = new Date();
    d.setDate(d.getDate() - (len - i));
    const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    dates.push(dateStr);

    const change = price * (Math.random() * 0.04 - 0.019);
    const newPrice = price + change;
    
    close.push(Number(newPrice.toFixed(2)));
    open.push(Number(price.toFixed(2)));
    high.push(Number((Math.max(price, newPrice) * (1 + Math.random() * 0.01)).toFixed(2)));
    low.push(Number((Math.min(price, newPrice) * (1 - Math.random() * 0.01)).toFixed(2)));

    // Calculate dynamic MA indicators
    const m5 = close.slice(-5).reduce((a,b)=>a+b, 0) / Math.min(5, close.length);
    const m20 = close.slice(-20).reduce((a,b)=>a+b, 0) / Math.min(20, close.length);
    ma5.push(Number(m5.toFixed(2)));
    ma20.push(Number(m20.toFixed(2)));

    rsiVal = Math.min(Math.max(rsiVal + (change > 0 ? 3 : -3) + (Math.random()*6 - 3), 10), 90);
    rsi.push(Number(rsiVal.toFixed(1)));

    const macdVal = (m5 - m20) * 0.1;
    const sigVal = macd.slice(-9).reduce((a,b)=>a+b, 0) / Math.min(9, macd.length || 1);
    macd.push(Number(macdVal.toFixed(2)));
    signal.push(Number(sigVal.toFixed(2)));
    macd_hist.push(Number((macdVal - sigVal).toFixed(2)));

    price = newPrice;
  }

  return { dates, close, open, high, low, ma5, ma20, rsi, macd, signal, macd_hist };
}

export function getMockFullAnalysis(ticker) {
  const base = mockStocks.find(s => s.ticker === ticker) || mockStocks[0];
  const detail = getMockStockDetail(ticker);
  
  const reco = base.recommendation;
  const explanation = reco === "BUY" 
    ? `Recommendation is BUY for ${ticker.replace('.NS', '')} because the short-term moving average (MA5 ₹${detail.ma5.toFixed(2)}) crossed above the long-term moving average (MA20 ₹${detail.ma20.toFixed(2)}), showing clear upward momentum. RSI at ${detail.rsi} confirms healthy buying pressure, and Google news sentiment is highly positive.`
    : reco === "SELL"
    ? `Recommendation is SELL for ${ticker.replace('.NS', '')} because the price dropped below key support lines. Short-term averages show a Death Cross formation, and high volumes on negative news days indicate aggressive distribution.`
    : `Recommendation is HOLD for ${ticker.replace('.NS', '')} as the stock is consolidating in a tight range between ₹${(base.current_price * 0.97).toFixed(2)} and ₹${(base.current_price * 1.03).toFixed(2)}. Technical indicators like RSI and MACD are currently neutral, and news sentiment lacks any major catalyst.`;

  return {
    ticker: ticker,
    name: base.name,
    sector: base.sector,
    description: `Leading player in ${base.sector} with robust market capitalization, strong corporate governance, and a solid financial track record in the Indian stock exchange.`,
    current_price: base.current_price,
    change: base.change,
    change_percent: base.change_percent,
    recommendation: reco,
    confidence: reco === "BUY" ? 82.5 : reco === "SELL" ? 74.0 : 55.2,
    explanation: explanation,
    factors: [
      { name: "Moving Averages", bias: reco === "BUY" ? "bullish" : reco === "SELL" ? "bearish" : "neutral", label: reco === "BUY" ? "Golden Cross Zone" : reco === "SELL" ? "Death Cross Zone" : "Consolidation", detail: reco === "BUY" ? "MA5 is above MA20" : reco === "SELL" ? "MA5 is below MA20" : "MA5 and MA20 are overlapping" },
      { name: "RSI (14)", bias: reco === "BUY" ? "bullish" : reco === "SELL" ? "bearish" : "neutral", label: reco === "BUY" ? "Strong Buy" : reco === "SELL" ? "Overbought/Declining" : "Neutral", detail: `RSI is currently at ${detail.rsi}` },
      { name: "MACD", bias: reco === "BUY" ? "bullish" : reco === "SELL" ? "bearish" : "neutral", label: reco === "BUY" ? "Bullish Cross" : reco === "SELL" ? "Bearish Cross" : "No Cross", detail: "MACD histogram shows supportive direction" },
      { name: "News Sentiment", bias: reco === "BUY" ? "bullish" : reco === "SELL" ? "bearish" : "neutral", label: "Positive Mood", detail: "Overall sentiment score is constructive" }
    ],
    positive_factors: reco === "BUY" ? [
      { name: "Moving Averages", detail: "Short term average MA5 is leading the long-term trend." },
      { name: "RSI", detail: "Healthy RSI level at 64, showing space for further upward rally." }
    ] : [],
    negative_factors: reco === "SELL" ? [
      { name: "MACD Crossover", detail: "Negative crossover detected on daily charts with increasing histogram bar size." }
    ] : [],
    what_if_scenarios: [
      `If RSI rises above 70, the stock will enter overbought conditions, possibly changing recommendation to HOLD.`,
      `If support at ₹${(base.current_price * 0.95).toFixed(2)} breaks, next support level is ₹${(base.current_price * 0.91).toFixed(2)}.`,
      `If MACD registers a bullish crossover, momentum will accelerate towards ₹${(base.current_price * 1.08).toFixed(2)}.`
    ],
    risk: {
      volatility_pct: 22.4,
      max_drawdown_pct: -15.8,
      sharpe_ratio: 1.45,
      stop_loss: base.current_price * 0.95,
      current_price: base.current_price
    },
    prediction: {
      direction: reco === "BUY" ? "UP" : reco === "SELL" ? "DOWN" : "UP",
      confidence: reco === "BUY" ? 78 : reco === "SELL" ? 72 : 55,
      accuracy: 68.4,
      feature_importance: { "RSI": 25, "MACD": 35, "MA5_MA20": 40 }
    },
    sentiment: {
      overall: reco === "BUY" ? "Positive" : reco === "SELL" ? "Negative" : "Neutral",
      confidence: 76.5,
      avg_polarity: reco === "BUY" ? 0.28 : reco === "SELL" ? -0.15 : 0.02,
      positive_pct: reco === "BUY" ? 65 : 20,
      neutral_pct: reco === "BUY" ? 25 : 60,
      negative_pct: reco === "BUY" ? 10 : 20,
      mood: reco === "BUY" ? "Very Optimistic" : reco === "SELL" ? "Cautious" : "Neutral",
      articles: [
        { title: `${base.name} reports healthy Q1 sales with robust operating margins.`, source: "Economic Times", published_at: "2026-07-14" },
        { title: `Brokerages lift price targets for ${base.ticker.replace('.NS','')} following positive guidance.`, source: "MoneyControl", published_at: "2026-07-13" },
        { title: `Market analysts recommend accumulating ${base.name} shares on corrections.`, source: "LiveMint", published_at: "2026-07-12" }
      ]
    },
    indicators: detail
  };
}

let _portfolioData = {
    total_invested: 154200.00,
    total_current: 171450.00,
    total_profit: 17250.00,
    total_roi_pct: 11.19,
    holdings: [
      { id: 1, ticker: "TCS.NS", shares: 20, purchase_price: 3600.00, current_price: 3850.25, invested: 72000.00, current_value: 77005.00, profit: 5005.00, roi_pct: 6.95, purchase_date: "2026-05-12" },
      { id: 2, ticker: "RELIANCE.NS", shares: 30, purchase_price: 2350.00, current_price: 2450.80, invested: 70500.00, current_value: 73524.00, profit: 3024.00, roi_pct: 4.29, purchase_date: "2026-06-01" },
      { id: 3, ticker: "HDFCBANK.NS", shares: 10, purchase_price: 1520.00, current_price: 1620.45, invested: 15200.00, current_value: 16204.50, profit: 1004.50, roi_pct: 6.61, purchase_date: "2026-06-25" }
    ],
    allocation: { "TCS.NS": 44.9, "RELIANCE.NS": 42.9, "HDFCBANK.NS": 12.2 },
    portfolio_risk: { weighted_volatility: 18.5, weighted_sharpe: 1.54, diversification: 3 }
};

export function getMockPortfolio() {
  return _portfolioData;
}

function recalculatePortfolio() {
  let total_invested = 0;
  let total_current = 0;

  _portfolioData.holdings.forEach(h => {
    total_invested += h.invested;
    total_current += h.current_value;
  });

  _portfolioData.total_invested = total_invested;
  _portfolioData.total_current = total_current;
  _portfolioData.total_profit = total_current - total_invested;
  _portfolioData.total_roi_pct = total_invested > 0 ? (_portfolioData.total_profit / total_invested) * 100 : 0;

  // Re-calculate allocation percentages
  const allocation = {};
  if (total_current > 0) {
    _portfolioData.holdings.forEach(h => {
      const pct = (h.current_value / total_current) * 100;
      allocation[h.ticker] = Number(pct.toFixed(1));
    });
  }
  _portfolioData.allocation = allocation;
}

export function addMockPortfolioHolding(holding) {
  let normalizedTicker = holding.ticker.toUpperCase().trim();
  if (!normalizedTicker.endsWith('.NS')) {
    normalizedTicker += '.NS';
  }

  const current_price = mockStocks.find(s => s.ticker === normalizedTicker)?.current_price || holding.purchase_price;
  const invested = holding.shares * holding.purchase_price;
  const current_value = holding.shares * current_price;
  const profit = current_value - invested;
  const roi_pct = (profit / invested) * 100;

  _portfolioData.holdings.push({
    id: Date.now(),
    ticker: normalizedTicker,
    shares: holding.shares,
    purchase_price: holding.purchase_price,
    current_price: current_price,
    invested,
    current_value,
    profit,
    roi_pct,
    purchase_date: holding.purchase_date || new Date().toISOString().slice(0,10)
  });
  
  recalculatePortfolio();
}

export function removeMockPortfolioHolding(id) {
  _portfolioData.holdings = _portfolioData.holdings.filter(h => h.id !== id);
  recalculatePortfolio();
}

export function getMockWatchlist() {
  return [
    { id: 1, ticker: "INFY.NS", added_at: "2026-07-01" },
    { id: 2, ticker: "SBIN.NS", added_at: "2026-07-05" },
    { id: 3, ticker: "TATAMOTORS.NS", added_at: "2026-07-10" }
  ];
}

let _alertsData = [
    { id: 1, ticker: "TCS.NS", target_price: 4000.00, direction: "above", triggered: false, created_at: "2026-07-10" },
    { id: 2, ticker: "RELIANCE.NS", target_price: 2400.00, direction: "below", triggered: true, triggered_at: "2026-07-14T15:30:00Z", created_at: "2026-07-05" },
    { id: 3, ticker: "HDFCBANK.NS", target_price: 1700.00, direction: "above", triggered: false, created_at: "2026-07-12" }
];

export function getMockAlerts() {
  return _alertsData;
}

export function addMockAlert(alert) {
  let normalizedTicker = alert.ticker.toUpperCase().trim();
  if (!normalizedTicker.endsWith('.NS')) {
    normalizedTicker += '.NS';
  }

  _alertsData.push({
    id: Date.now(),
    ticker: normalizedTicker,
    target_price: alert.target_price,
    direction: alert.direction,
    triggered: false,
    created_at: new Date().toISOString().slice(0,10)
  });
}

export function removeMockAlert(id) {
  _alertsData = _alertsData.filter(a => a.id !== id);
}

export function getMockBacktest(ticker) {
  const base = mockStocks.find(s => s.ticker === ticker) || mockStocks[0];
  const dates = [];
  const strategy = [];
  const buyhold = [];
  
  let capStrat = 100000;
  let capBH = 100000;
  
  for (let i = 0; i < 30; i++) {
    const d = new Date();
    d.setDate(d.getDate() - (30 - i));
    dates.push(d.toISOString().slice(0, 10));

    // strategy performs slightly better in the simulation
    const multBH = 1 + (Math.random() * 0.03 - 0.013);
    const multStrat = 1 + (Math.random() * 0.032 - 0.012);
    
    capBH *= multBH;
    capStrat *= multStrat;
    
    strategy.push(Math.round(capStrat));
    buyhold.push(Math.round(capBH));
  }

  const stratRet = ((capStrat - 100000) / 100000) * 100;
  const bhRet = ((capBH - 100000) / 100000) * 100;

  return {
    ticker: ticker,
    strategy_return: stratRet,
    buyhold_return: bhRet,
    outperformance: stratRet - bhRet,
    win_rate: 68.5,
    total_trades: 12,
    wins: 8,
    losses: 4,
    max_drawdown: -6.4,
    sharpe_ratio: 1.82,
    initial_capital: 100000,
    final_capital: Math.round(capStrat),
    equity_curve: { dates, strategy, buyhold },
    signals: [
      { date: dates[5], action: "BUY", price: base.current_price * 0.94, shares: 20 },
      { date: dates[12], action: "SELL", price: base.current_price * 0.98, shares: 20, profit: 800 },
      { date: dates[18], action: "BUY", price: base.current_price * 0.96, shares: 20 }
    ],
    period: { start: dates[0], end: dates[29] }
  };
}

export function getMockAssistant(query) {
  const queryUpper = query.toUpperCase();
  let ticker = "TCS.NS";
  
  for (const s of mockStocks) {
    const name = s.name.toUpperCase();
    const tick = s.ticker.toUpperCase().replace('.NS', '');
    if (queryUpper.includes(tick) || queryUpper.includes(name) || queryUpper.includes(s.ticker.toUpperCase())) {
      ticker = s.ticker;
      break;
    }
  }

  const base = mockStocks.find(s => s.ticker === ticker) || mockStocks[0];
  const reco = base.recommendation;
  
  // Custom response based on Tamil/Hindi/English query
  const isTamil = /[தநளரவமஸஹிபக]/.test(query);
  const isHindi = /[कखगघमयरलवशसह]/.test(query);

  if (isTamil) {
    return {
      detected_language: "ta",
      ticker_found: ticker,
      response: `பங்கு: ${base.name} (${ticker})\n\nபரிந்துரை: ${reco} (நம்பிக்கை: ${reco === "BUY" ? "82%" : reco === "SELL" ? "74%" : "55%"})\n\nஇது ஒரு கல்வி நோக்கத்திற்கான தகவல் மட்டுமே, முதலீட்டு ஆலோசனை அல்ல.`,
      response_english: `Stock: ${base.name} (${ticker})\n\nRecommendation: ${reco} (Confidence: ${reco === "BUY" ? "82%" : reco === "SELL" ? "74%" : "55%"})\n\nFor educational purposes only.`
    };
  }

  if (isHindi) {
    return {
      detected_language: "hi",
      ticker_found: ticker,
      response: `स्टॉक: ${base.name} (${ticker})\n\nसिफारिश: ${reco} (आत्मविश्वास: ${reco === "BUY" ? "82%" : reco === "SELL" ? "74%" : "55%"})\n\nयह केवल शैक्षिक उद्देश्यों के लिए है, वित्तीय सलाह नहीं।`,
      response_english: `Stock: ${base.name} (${ticker})\n\nRecommendation: ${reco} (Confidence: ${reco === "BUY" ? "82%" : reco === "SELL" ? "74%" : "55%"})\n\nFor educational purposes only.`
    };
  }

  return {
    detected_language: "en",
    ticker_found: ticker,
    response: `Stock: ${base.name} (${ticker})\n\nRecommendation: ${reco} (Confidence: ${reco === "BUY" ? "82%" : reco === "SELL" ? "74%" : "55%"})\n\nTechnical signals are generally pointing to a ${reco.toLowerCase()} stance. Volatility index remains stable at 22%.`,
    response_english: `Stock: ${base.name} (${ticker})\n\nRecommendation: ${reco} (Confidence: ${reco === "BUY" ? "82%" : reco === "SELL" ? "74%" : "55%"})\n\nTechnical signals are generally pointing to a ${reco.toLowerCase()} stance. Volatility index remains stable at 22%.`
  };
}
