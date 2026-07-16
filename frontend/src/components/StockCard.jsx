import { useNavigate } from 'react-router-dom';
import { TrendingUp, TrendingDown, Minus, ArrowRight } from 'lucide-react';

export default function StockCard({ stock }) {
  const navigate = useNavigate();
  const isUp   = stock.change_percent > 0;
  const isDown = stock.change_percent < 0;

  const recColors = {
    BUY:  'badge-buy',
    SELL: 'badge-sell',
    HOLD: 'badge-hold',
  };

  return (
    <div
      onClick={() => navigate(`/stock/${stock.ticker}`)}
      className="glass-card p-5 cursor-pointer hover-lift group transition-all duration-200 hover:border-slate-600"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm font-bold text-slate-100">{stock.ticker.replace('.NS', '')}</span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${recColors[stock.recommendation] || 'badge-hold'}`}>
              {stock.recommendation || 'HOLD'}
            </span>
          </div>
          <p className="text-xs text-slate-400 line-clamp-1">{stock.name}</p>
        </div>
        <ArrowRight size={16} className="text-slate-600 group-hover:text-emerald-400 transition-colors shrink-0 mt-1" />
      </div>

      {/* Price */}
      <div className="flex items-end justify-between">
        <div>
          <div className="text-2xl font-bold text-slate-100">
            ₹{stock.current_price?.toLocaleString('en-IN', { minimumFractionDigits: 2 }) || '—'}
          </div>
          <div className={`flex items-center gap-1 mt-1 text-sm font-medium ${isUp ? 'text-emerald-400' : isDown ? 'text-red-400' : 'text-slate-400'}`}>
            {isUp ? <TrendingUp size={14} /> : isDown ? <TrendingDown size={14} /> : <Minus size={14} />}
            <span>{isUp ? '+' : ''}{stock.change?.toFixed(2)} ({isUp ? '+' : ''}{stock.change_percent?.toFixed(2)}%)</span>
          </div>
        </div>

        {/* Mini sector tag */}
        <span className="text-xs text-slate-500 bg-slate-800/60 px-2 py-1 rounded-lg">{stock.sector?.split(' ')[0]}</span>
      </div>

      {/* Volume bar */}
      {stock.volume > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-700/50">
          <div className="flex justify-between text-xs text-slate-500">
            <span>Volume</span>
            <span>{(stock.volume / 1_000_000).toFixed(2)}M</span>
          </div>
        </div>
      )}
    </div>
  );
}
