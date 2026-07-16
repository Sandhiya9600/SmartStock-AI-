import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, RefreshCw, Search } from 'lucide-react';
import { stocksAPI } from '../services/api';
import StockCard from '../components/StockCard';
import { SkeletonCard } from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function DashboardPage() {
  const { user } = useAuth();
  const [stocks, setStocks]     = useState([]);
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter]     = useState('ALL');
  const [search, setSearch]     = useState('');

  const SECTORS = ['ALL', 'Technology', 'Financial Services', 'Energy & Conglomerate', 'Automobile', 'Healthcare', 'Consumer Goods', 'Communication Services', 'Utilities', 'Industrials'];

  const fetchStocks = async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      const res = await stocksAPI.getAll();
      const data = res.data?.data || [];
      // Add placeholder recommendation (full rec needs separate call — we'll use a heuristic here)
      const enriched = data.map(s => ({
        ...s,
        recommendation: s.change_percent > 0.5 ? 'BUY' : s.change_percent < -0.5 ? 'SELL' : 'HOLD',
      }));
      setStocks(enriched);
    } catch (e) {
      toast.error('Could not load stocks. Is the backend running?');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchStocks(); }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchStocks(false);
    toast.success('Refreshing market data...');
  };

  const filtered = stocks.filter(s => {
    const matchSector = filter === 'ALL' || s.sector === filter;
    const matchSearch = !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.ticker.toLowerCase().includes(search.toLowerCase());
    return matchSector && matchSearch;
  });

  const gainers = [...stocks].sort((a, b) => (b.change_percent || 0) - (a.change_percent || 0)).slice(0, 3);
  const losers  = [...stocks].sort((a, b) => (a.change_percent || 0) - (b.change_percent || 0)).slice(0, 3);

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-8 fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100">
              Good {new Date().getHours() < 12 ? 'morning' : 'afternoon'}, {user?.name || 'Investor'} 👋
            </h1>
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse-green" />
              <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider">Live Market</span>
            </div>
          </div>
          <p className="text-slate-400 text-sm mt-1">NSE India • {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
        </div>
        <button
          onClick={handleRefresh} disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-sm text-slate-300 transition-all disabled:opacity-50"
        >
          <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Market Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {loading ? Array(4).fill(0).map((_, i) => <SkeletonCard key={i} />) :
          [
            { label: 'Total Stocks', value: stocks.length, color: 'text-slate-100' },
            { label: 'Gainers Today', value: stocks.filter(s => s.change_percent > 0).length, color: 'text-emerald-400' },
            { label: 'Losers Today',  value: stocks.filter(s => s.change_percent < 0).length, color: 'text-red-400' },
            { label: 'Flat',          value: stocks.filter(s => Math.abs(s.change_percent) <= 0.1).length, color: 'text-amber-400' },
          ].map(({ label, value, color }) => (
            <div key={label} className="glass-card p-4">
              <div className={`text-2xl font-bold ${color}`}>{value}</div>
              <div className="text-xs text-slate-400 mt-1">{label}</div>
            </div>
          ))
        }
      </div>

      {/* Top Gainers / Losers */}
      {!loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          <div className="glass-card p-4">
            <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm mb-3">
              <TrendingUp size={15} /> Top Gainers
            </div>
            {gainers.map(s => (
              <div key={s.ticker} className="flex justify-between items-center py-1.5 border-b border-slate-800/50 last:border-0">
                <span className="text-sm text-slate-200">{s.ticker.replace('.NS', '')}</span>
                <span className="text-sm text-emerald-400 font-semibold">+{s.change_percent?.toFixed(2)}%</span>
              </div>
            ))}
          </div>
          <div className="glass-card p-4">
            <div className="flex items-center gap-2 text-red-400 font-semibold text-sm mb-3">
              <TrendingDown size={15} /> Top Losers
            </div>
            {losers.map(s => (
              <div key={s.ticker} className="flex justify-between items-center py-1.5 border-b border-slate-800/50 last:border-0">
                <span className="text-sm text-slate-200">{s.ticker.replace('.NS', '')}</span>
                <span className="text-sm text-red-400 font-semibold">{s.change_percent?.toFixed(2)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex items-center gap-2 bg-slate-800/60 border border-slate-700 rounded-xl px-3 py-2 flex-1">
          <Search size={15} className="text-slate-400 shrink-0" />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search stocks..."
            className="bg-transparent text-sm text-slate-200 placeholder-slate-500 outline-none w-full"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {['ALL', 'Technology', 'Financial Services', 'Automobile'].map(s => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${filter === s ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' : 'text-slate-400 hover:text-slate-200 bg-slate-800/40 border border-slate-700'}`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Stock Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array(12).fill(0).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(s => <StockCard key={s.ticker} stock={s} />)}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-slate-500">
          <Search size={40} className="mb-3 opacity-50" />
          <p>No stocks match your search or filter.</p>
        </div>
      )}
    </div>
  );
}
