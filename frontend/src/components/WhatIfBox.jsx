import { Lightbulb } from 'lucide-react';

export default function WhatIfBox({ scenarios }) {
  if (!scenarios?.length) return null;

  return (
    <div className="glass-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Lightbulb size={16} className="text-amber-400" />
        <h3 className="text-sm font-semibold text-slate-200">What-If Scenarios</h3>
      </div>
      <div className="space-y-3">
        {scenarios.map((s, i) => (
          <div key={i} className="flex items-start gap-3 bg-slate-800/50 rounded-xl p-3">
            <div className="w-6 h-6 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0 mt-0.5">
              <span className="text-amber-400 text-xs font-bold">{i + 1}</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{s}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
