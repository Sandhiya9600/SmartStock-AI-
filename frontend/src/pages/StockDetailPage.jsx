import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Activity, TrendingUp, TrendingDown, Newspaper, Calendar, RefreshCw } from 'lucide-react';
import { stocksAPI, analysisAPI, backtestAPI } from '../services/api';
import PriceChart from '../components/PriceChart';
import { RSIChart, MACDChart } from '../components/IndicatorChart';
import RecommendationCard from '../components/RecommendationCard';
import WhatIfBox from '../components/WhatIfBox';
import BacktestChart from '../components/BacktestChart';
import { LoadingSpinner, SkeletonBlock } from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

const SentimentBadge = ({ label }) => {
  const map = { Positive: 'text-emerald-400 bg-emerald-500/10', Negative: 'text-red-400 bg-red-500/10', Neutral: 'text-slate-400 bg-slate-700/50' };
  return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${map[label] || map.Neutral}`}>{label}</span>;
};

export default function StockDetailPage() {
  const { ticker } = useParams();
  const navigate   = useNavigate();
  const [analysis, setAnalysis]   = useState(null);
  const [history,  setHistory]    = useState(null);
  const [backtest, setBacktest]   = useState(null);
  const [loading,  setLoading]    = useState(true);
  const [period,   setPeriod]     = useState('3mo');
  const [btStart,  setBtStart]    = useState('');
  const [btEnd,    setBtEnd]      = useState('');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [analysisRes, histRes] = await Promise.all([
        analysisAPI.getFullAnalysis(ticker),
        stocksAPI.getHistory(ticker, period),
      ]);
      setAnalysis(analysisRes.data?.data);
      setHistory(histRes.data?.data);
    } catch (e) {
      toast.error(`Failed to load data for ${ticker}`);
    } finally {
      setLoading(false);
    }
  }, [ticker, period]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const runBacktest = async () => {
    try {
      const res = await backtestAPI.run(ticker, btStart || undefined, btEnd || undefined);
      const result = res.data?.data;
      // If backend returned success:false or empty equity curve, use mock data
      if (!result || !result.equity_curve?.dates?.length) {
        const { getMockBacktest } = await import('../services/mockData');
        const mockResult = getMockBacktest(ticker);
        setBacktest(mockResult);
        toast.success('Backtest complete (demo data)!');
      } else {
        setBacktest(result);
        toast.success('Backtest complete!');
      }
    } catch {
      // Network error — also fall back to mock
      try {
        const { getMockBacktest } = await import('../services/mockData');
        const mockResult = getMockBacktest(ticker);
        setBacktest(mockResult);
        toast.success('Backtest complete (demo data)!');
      } catch {
        toast.error('Backtest failed.');
      }
    }
  };

  const price = analysis?.current_price;
  const isUp  = (price?.change || analysis?.change) > 0;
  const indicators = analysis?.indicators || {};

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 fade-in">
      {/* Back */}
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-400 hover:text-slate-200 mb-6 transition-colors text-sm">
        <ArrowLeft size={16} /> Back to Dashboard
      </button>

      {loading ? (
        <div className="space-y-6">
          <SkeletonBlock h="h-32" />
          <SkeletonBlock h="h-80" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SkeletonBlock h="h-60" />
            <SkeletonBlock h="h-60" />
          </div>
        </div>
      ) : !analysis ? (
        <div className="flex flex-col items-center py-20 text-slate-500">
          <p>Could not load analysis for {ticker}. Please try again.</p>
        </div>
      ) : (
        <>
          {/* Stock Header */}
          <div className="glass-card p-6 mb-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h1 className="text-3xl font-extrabold text-slate-100">{ticker.replace('.NS', '')}</h1>
                  <span className="text-slate-500 text-sm">{ticker}</span>
                </div>
                <p className="text-slate-400 text-sm">{analysis.name} • {analysis.sector}</p>
                <p className="text-slate-500 text-xs mt-1">{analysis.description}</p>
              </div>
              <div className="text-right">
                <div className="text-3xl font-black text-slate-100">
                  ₹{analysis.current_price?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '—'}
                </div>
                <div className={`flex items-center justify-end gap-1 text-base font-semibold mt-1 ${isUp ? 'text-emerald-400' : 'text-red-400'}`}>
                  {isUp ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                  {isUp ? '+' : ''}{analysis.change?.toFixed(2)} ({isUp ? '+' : ''}{analysis.change_percent?.toFixed(2)}%)
                </div>
              </div>
            </div>

            {/* Quick stats */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mt-5 pt-5 border-t border-slate-700/50">
              {[
                { label: 'RSI',         val: indicators.rsi?.toFixed(1),         sub: indicators.rsi_status },
                { label: 'MA5',         val: `₹${indicators.ma5?.toFixed(0)}`,   sub: 'Moving Avg' },
                { label: 'MA20',        val: `₹${indicators.ma20?.toFixed(0)}`,  sub: 'Moving Avg' },
                { label: 'MACD',        val: indicators.macd_line?.toFixed(2),   sub: indicators.macd_status },
                { label: 'Volatility',  val: analysis.risk?.volatility_pct ? `${analysis.risk.volatility_pct}%` : '—', sub: 'Annual' },
                { label: 'Sharpe',      val: analysis.risk?.sharpe_ratio?.toFixed(2), sub: 'Ratio' },
              ].map(({ label, val, sub }) => (
                <div key={label} className="bg-slate-800/60 rounded-xl p-3 text-center">
                  <div className="text-sm font-bold text-slate-100">{val || '—'}</div>
                  <div className="text-xs text-slate-500">{label}</div>
                  {sub && <div className="text-xs text-slate-600 truncate">{sub}</div>}
                </div>
              ))}
            </div>
          </div>

          {/* Price Chart */}
          <div className="glass-card p-6 mb-6">
            <h2 className="text-base font-bold text-slate-200 mb-4 flex items-center gap-2">
              <Activity size={16} className="text-emerald-400" /> Price History
            </h2>
            <PriceChart
              ticker={ticker}
              series={indicators.series}
              onPeriodChange={p => { setPeriod(p); fetchAll(); }}
            />
          </div>

          {/* RSI + MACD */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
            <div className="glass-card p-5">
              <RSIChart series={indicators.series} />
            </div>
            <div className="glass-card p-5">
              <MACDChart series={indicators.series} />
            </div>
          </div>

          {/* Recommendation + WhatIf */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            <div className="lg:col-span-2">
              <RecommendationCard data={analysis} />
            </div>
            <div>
              <WhatIfBox scenarios={analysis.what_if_scenarios} />
            </div>
          </div>

          {/* Sentiment & News */}
          {analysis.sentiment && (
            <div className="glass-card p-6 mb-6">
              <h2 className="text-base font-bold text-slate-200 mb-4 flex items-center gap-2">
                <Newspaper size={16} className="text-blue-400" /> News Sentiment
              </h2>
              <div className="flex items-center gap-6 mb-5">
                <div className="flex-1 space-y-2">
                  {[
                    { label: 'Positive', pct: analysis.sentiment.positive_pct, color: 'bg-emerald-500' },
                    { label: 'Neutral',  pct: analysis.sentiment.neutral_pct,  color: 'bg-slate-500' },
                    { label: 'Negative', pct: analysis.sentiment.negative_pct, color: 'bg-red-500' },
                  ].map(({ label, pct, color }) => (
                    <div key={label} className="flex items-center gap-3">
                      <span className="text-xs text-slate-400 w-14">{label}</span>
                      <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
                        <div className={`h-full ${color} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs text-slate-400 w-8 text-right">{pct}%</span>
                    </div>
                  ))}
                </div>
                <div className="text-center">
                  <div className={`text-xl font-bold ${analysis.sentiment.overall === 'Positive' ? 'text-emerald-400' : analysis.sentiment.overall === 'Negative' ? 'text-red-400' : 'text-slate-400'}`}>
                    {analysis.sentiment.mood || analysis.sentiment.overall}
                  </div>
                  <div className="text-xs text-slate-500">Polarity: {analysis.sentiment.avg_polarity?.toFixed(3)}</div>
                </div>
              </div>

              {/* Headlines */}
              {analysis.sentiment.articles?.length > 0 && (
                <div className="space-y-2">
                  {analysis.sentiment.articles.slice(0, 5).map((a, i) => (
                    <div key={i} className="flex items-start gap-3 bg-slate-800/40 rounded-xl p-3">
                      <Newspaper size={13} className="text-slate-500 mt-0.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-slate-300 line-clamp-2">{a.title}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-slate-500">{a.source}</span>
                          <span className="text-slate-600">•</span>
                          <span className="text-xs text-slate-500">{a.published_at?.slice(0, 10)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Backtest */}
          <div className="glass-card p-6 mb-6">
            <h2 className="text-base font-bold text-slate-200 mb-4 flex items-center gap-2">
              <Calendar size={16} className="text-purple-400" /> Strategy Backtesting
            </h2>
            <div className="flex flex-wrap items-end gap-3 mb-5">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Start Date</label>
                <input type="date" value={btStart} onChange={e => setBtStart(e.target.value)}
                  className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-200 outline-none focus:border-emerald-500/60" />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">End Date</label>
                <input type="date" value={btEnd} onChange={e => setBtEnd(e.target.value)}
                  className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-200 outline-none focus:border-emerald-500/60" />
              </div>
              <button onClick={runBacktest}
                className="flex items-center gap-2 px-4 py-2 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 border border-purple-500/30 rounded-xl text-sm font-semibold transition-all">
                <RefreshCw size={14} /> Run Backtest
              </button>
            </div>
            <BacktestChart data={backtest} />
          </div>

          {/* Risk Metrics */}
          {analysis.risk && (
            <div className="glass-card p-6">
              <h2 className="text-base font-bold text-slate-200 mb-4">Risk Metrics</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Volatility',     val: `${analysis.risk.volatility_pct}%`, desc: 'Annualised' },
                  { label: 'Max Drawdown',   val: `${analysis.risk.max_drawdown_pct}%`, desc: 'Peak to trough' },
                  { label: 'Sharpe Ratio',   val: analysis.risk.sharpe_ratio?.toFixed(2), desc: 'Risk-adjusted' },
                  { label: 'Stop Loss',      val: `₹${analysis.risk.stop_loss?.toFixed(2)}`, desc: '2-sigma rule' },
                ].map(({ label, val, desc }) => (
                  <div key={label} className="bg-slate-800/60 rounded-xl p-4">
                    <div className="text-base font-bold text-slate-100">{val || '—'}</div>
                    <div className="text-xs font-medium text-slate-300 mt-1">{label}</div>
                    <div className="text-xs text-slate-500">{desc}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
