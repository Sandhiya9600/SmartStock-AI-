// =============================================================================
// Smart Stock Decision System — API Service Layer
// =============================================================================
// Centralized Axios instance with automatic JWT token attachment, global error
// handling, and seamless mock fallbacks for all endpoints.
// =============================================================================

import axios from 'axios';
import * as mock from './mockData';

const BASE_URL = '/api';

// Create Axios instance with base config
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Helper to determine mock response based on request URL
const getMockResponse = (config) => {
  if (!config) return null;
  const url = config.url || '';
  const method = config.method?.toLowerCase() || 'get';

  console.warn(`[Axios Fallback] Request to "${url}" failed. Serving mock data.`);

  if (url === '/stocks/' || url === '/stocks') {
    return { data: { success: true, data: mock.mockStocks, total: mock.mockStocks.length } };
  }
  
  if (url.startsWith('/stocks/search')) {
    const params = new URLSearchParams(url.split('?')[1] || '');
    const q = params.get('q')?.toLowerCase() || '';
    const filtered = mock.mockStocks.filter(s => 
      s.ticker.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
    );
    return { data: { success: true, data: filtered, query: q } };
  }

  const stockMatch = url.match(/^\/stocks\/([A-Z0-9.]+NS)\/history/);
  if (stockMatch) {
    const ticker = stockMatch[1];
    const params = new URLSearchParams(url.split('?')[1] || '');
    const period = params.get('period') || '3mo';
    const candlesData = mock.getMockHistory(ticker, period);
    const candles = candlesData.dates.map((date, i) => ({
      date,
      open: candlesData.open[i],
      high: candlesData.high[i],
      low: candlesData.low[i],
      close: candlesData.close[i],
      volume: 100000 + Math.floor(Math.random() * 5000000),
    }));
    return { data: { success: true, data: { ticker, period, candles } } };
  }

  const stockDetailMatch = url.match(/^\/stocks\/([A-Z0-9.]+NS)/);
  if (stockDetailMatch) {
    const ticker = stockDetailMatch[1];
    return { data: { success: true, data: mock.getMockStockDetail(ticker) } };
  }

  const fullAnalysisMatch = url.match(/^\/analysis\/([A-Z0-9.]+NS)\/full/);
  if (fullAnalysisMatch) {
    const ticker = fullAnalysisMatch[1];
    return { data: { success: true, data: mock.getMockFullAnalysis(ticker) } };
  }

  const recMatch = url.match(/^\/analysis\/([A-Z0-9.]+NS)\/recommendation/);
  if (recMatch) {
    const ticker = recMatch[1];
    return { data: { success: true, data: mock.getMockFullAnalysis(ticker) } };
  }

  const predMatch = url.match(/^\/analysis\/([A-Z0-9.]+NS)\/prediction/);
  if (predMatch) {
    const ticker = predMatch[1];
    return { data: { success: true, data: mock.getMockFullAnalysis(ticker).prediction } };
  }

  const sentMatch = url.match(/^\/analysis\/([A-Z0-9.]+NS)\/sentiment/);
  if (sentMatch) {
    const ticker = sentMatch[1];
    return { data: { success: true, data: mock.getMockFullAnalysis(ticker).sentiment } };
  }

  const techMatch = url.match(/^\/analysis\/([A-Z0-9.]+NS)\/technical/);
  if (techMatch) {
    const ticker = techMatch[1];
    return { data: { success: true, data: mock.getMockStockDetail(ticker) } };
  }

  if (url === '/portfolio' || url === '/portfolio/') {
    if (method === 'get') {
      return { data: { success: true, data: mock.getMockPortfolio() } };
    }
    if (method === 'post') {
      const payload = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
      mock.addMockPortfolioHolding(payload);
    }
    return { data: { success: true, message: "Mock operation completed successfully." } };
  }

  if (url.startsWith('/portfolio/')) {
    if (method === 'delete') {
      const parts = url.split('/');
      const id = parseInt(parts[parts.length - 1]);
      if (!isNaN(id)) {
        mock.removeMockPortfolioHolding(id);
      }
    }
    return { data: { success: true, message: "Mock holding removed." } };
  }

  if (url === '/watchlist' || url === '/watchlist/') {
    if (method === 'get') {
      return { data: { success: true, data: mock.getMockWatchlist() } };
    }
    return { data: { success: true, message: "Mock operation completed successfully." } };
  }

  if (url.startsWith('/watchlist/')) {
    return { data: { success: true, message: "Mock watchlist item removed." } };
  }

  if (url === '/alerts' || url === '/alerts/') {
    if (method === 'get') {
      return { data: { success: true, data: mock.getMockAlerts() } };
    }
    if (method === 'post') {
      const payload = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
      mock.addMockAlert(payload);
    }
    return { data: { success: true, message: "Mock alert created." } };
  }

  if (url.startsWith('/alerts/')) {
    if (method === 'delete') {
      const parts = url.split('/');
      const id = parseInt(parts[parts.length - 1]);
      if (!isNaN(id)) {
        mock.removeMockAlert(id);
      }
    }
    return { data: { success: true, message: "Mock alert operation completed." } };
  }

  const backtestMatch = url.match(/^\/backtest\/([A-Z0-9.]+NS)/);
  if (backtestMatch) {
    const ticker = backtestMatch[1];
    return { data: { success: true, data: mock.getMockBacktest(ticker) } };
  }

  if (url === '/assistant/query' || url === '/assistant/query/') {
    let q = '';
    try {
      q = config.data ? (typeof config.data === 'string' ? JSON.parse(config.data).query : config.data.query) : '';
    } catch (e) {
      q = config.data?.query || '';
    }
    return { data: { success: true, data: mock.getMockAssistant(q) } };
  }

  if (url === '/auth/signup' || url === '/auth/signup/') {
    let p = {};
    try {
      p = config.data ? (typeof config.data === 'string' ? JSON.parse(config.data) : config.data) : {};
    } catch (e) {
      p = config.data || {};
    }
    return { data: { access_token: "demo-token-123456", user: { id: 999, email: p.email || "guest@example.com", name: p.name || "Demo Investor" } } };
  }
  if (url === '/auth/login' || url === '/auth/login/') {
    let p = {};
    try {
      p = config.data ? (typeof config.data === 'string' ? JSON.parse(config.data) : config.data) : {};
    } catch (e) {
      p = config.data || {};
    }
    return { data: { access_token: "demo-token-123456", user: { id: 999, email: p.email || "guest@example.com", name: "Demo Investor" } } };
  }
  if (url === '/auth/me' || url === '/auth/me/') {
    return { data: { id: 999, email: "guest@example.com", name: "Demo Investor" } };
  }

  return { data: { success: true, data: null } };
};

// Global error handler + mock fallback
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    const hasToken = !!localStorage.getItem('token');

    // Never serve mock data for authentication routes
    if (url.includes('/auth/login') || url.includes('/auth/signup') || url.includes('/auth/me')) {
      return Promise.reject(err);
    }

    // When the user is authenticated (has a token), never serve mock data
    // for user-specific endpoints — let errors propagate so the UI handles
    // them properly (e.g. prompting re-login on 401).
    if (hasToken && (
      url.startsWith('/portfolio') ||
      url.startsWith('/watchlist') ||
      url.startsWith('/alerts')
    )) {
      return Promise.reject(err);
    }

    // For unauthenticated users or non-user-specific endpoints,
    // fall back to mock data so the demo/preview still works.
    const mockRes = getMockResponse(err.config);
    if (mockRes) {
      return Promise.resolve(mockRes);
    }
    return Promise.reject(err);
  }
);

// ---------------------------------------------------------------------------
// AUTH
// ---------------------------------------------------------------------------
export const authAPI = {
  signup: (data) => api.post('/auth/signup', data),
  login:  (data) => api.post('/auth/login',  data),
  getMe:  ()     => api.get('/auth/me'),
};

// ---------------------------------------------------------------------------
// STOCKS
// ---------------------------------------------------------------------------
export const stocksAPI = {
  getAll:    ()       => api.get('/stocks/'),
  getOne:    (ticker) => api.get(`/stocks/${ticker}`),
  getHistory:(ticker, period='3mo') => api.get(`/stocks/${ticker}/history?period=${period}`),
  search:    (q)      => api.get(`/stocks/search?q=${encodeURIComponent(q)}`),
  refresh:   (ticker) => api.post(`/stocks/${ticker}/refresh`),
};

// ---------------------------------------------------------------------------
// ANALYSIS
// ---------------------------------------------------------------------------
export const analysisAPI = {
  getFullAnalysis:    (ticker) => api.get(`/analysis/${ticker}/full`),
  getTechnical:       (ticker) => api.get(`/analysis/${ticker}/technical`),
  getPrediction:      (ticker) => api.get(`/analysis/${ticker}/prediction`),
  getSentiment:       (ticker) => api.get(`/analysis/${ticker}/sentiment`),
  getRecommendation:  (ticker) => api.get(`/analysis/${ticker}/recommendation`),
};

// ---------------------------------------------------------------------------
// PORTFOLIO
// ---------------------------------------------------------------------------
export const portfolioAPI = {
  get:       ()       => api.get('/portfolio'),
  add:       (data)   => api.post('/portfolio', data),
  remove:    (id)     => api.delete(`/portfolio/${id}`),
};

// ---------------------------------------------------------------------------
// WATCHLIST
// ---------------------------------------------------------------------------
export const watchlistAPI = {
  get:    ()       => api.get('/watchlist'),
  add:    (ticker) => api.post('/watchlist', { ticker }),
  remove: (ticker) => api.delete(`/watchlist/${ticker}`),
};

// ---------------------------------------------------------------------------
// ALERTS
// ---------------------------------------------------------------------------
export const alertsAPI = {
  get:         ()    => api.get('/alerts/'),
  getTriggered:()    => api.get('/alerts/triggered'),
  create: (data)     => api.post('/alerts/', data),
  delete: (id)       => api.delete(`/alerts/${id}`),
};

// ---------------------------------------------------------------------------
// BACKTEST
// ---------------------------------------------------------------------------
export const backtestAPI = {
  run: (ticker, startDate, endDate) => {
    let url = `/backtest/${ticker}`;
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate)   params.append('end_date', endDate);
    if (params.toString()) url += `?${params.toString()}`;
    return api.get(url);
  },
};

// ---------------------------------------------------------------------------
// ASSISTANT
// ---------------------------------------------------------------------------
export const assistantAPI = {
  query: (query) => api.post('/assistant/query', { query }),
};
