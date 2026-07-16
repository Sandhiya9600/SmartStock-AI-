import { TrendingUp, TrendingDown, Minus, Info, CheckCircle, AlertCircle } from 'lucide-react';

export default function RecommendationCard({ data }) {
  if (!data) return null;

  const { recommendation, confidence, explanation, positive_factors, negative_factors } = data;

  const config = {
    BUY:  { color: 'emerald', icon: TrendingUp,   bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400', label: '📈 BUY' },
    SELL: { color: 'red',     icon: TrendingDown,  bg: 'bg-red-500/10',     border: 'border-red-500/30',     text: 'text-red-400',     label: '📉 SELL' },
    HOLD: { color: 'amber',   icon: Minus,         bg: 'bg-amber-500/10',   border: 'border-amber-500/30',   text: 'text-amber-400',   label: '⏸️ HOLD' },
  }[recommendation] || config?.HOLD;

  const Icon = config.icon;
  const barWidth = `${confidence}%`;

  return (
    <div className={`glass-card p-6 border ${config.border} ${config.bg}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-2xl ${config.bg} flex items-center justify-center`}>
            <Icon size={22} className={config.text} />
          </div>
          <div>
            <div className={`text-2xl font-extrabold ${config.text}`}>{config.label}</div>
            <div className="text-xs text-slate-400">AI Recommendation</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-lg font-bold text-slate-100">{confidence?.toFixed(1)}%</div>
          <div className="text-xs text-slate-400">Confidence</div>
        </div>
      </div>

      {/* Confidence bar */}
      <div className="mb-5">
        <div className="flex justify-between text-xs text-slate-500 mb-1">
          <span>Confidence Level</span>
          <span>{confidence?.toFixed(1)}%</span>
        </div>
        <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              recommendation === 'BUY' ? 'bg-emerald-500' :
              recommendation === 'SELL' ? 'bg-red-500' : 'bg-amber-500'
            }`}
            style={{ width: barWidth }}
          />
        </div>
      </div>

      {/* Explanation */}
      {explanation && (
        <div className="bg-slate-800/60 rounded-xl p-4 mb-5">
          <div className="flex items-start gap-2">
            <Info size={15} className="text-blue-400 mt-0.5 shrink-0" />
            <p className="text-sm text-slate-300 leading-relaxed">{explanation}</p>
          </div>
        </div>
      )}

      {/* Factors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {positive_factors?.length > 0 && (
          <div>
            <div className="text-xs font-semibold text-emerald-400 mb-2 flex items-center gap-1">
              <CheckCircle size={12} /> Bullish Signals
            </div>
            {positive_factors.map((f, i) => (
              <div key={i} className="flex items-start gap-2 mb-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0" />
                <div>
                  <div className="text-xs font-medium text-slate-200">{f.name}</div>
                  <div className="text-xs text-slate-400">{f.detail}</div>
                </div>
              </div>
            ))}
          </div>
        )}
        {negative_factors?.length > 0 && (
          <div>
            <div className="text-xs font-semibold text-red-400 mb-2 flex items-center gap-1">
              <AlertCircle size={12} /> Bearish Signals
            </div>
            {negative_factors.map((f, i) => (
              <div key={i} className="flex items-start gap-2 mb-2">
                <div className="w-1.5 h-1.5 rounded-full bg-red-400 mt-2 shrink-0" />
                <div>
                  <div className="text-xs font-medium text-slate-200">{f.name}</div>
                  <div className="text-xs text-slate-400">{f.detail}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
