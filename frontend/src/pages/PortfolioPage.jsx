import { useState, useEffect } from 'react';
import { Plus, Trash2, BriefcaseBusiness, TrendingUp, TrendingDown } from 'lucide-react';
import { portfolioAPI } from '../services/api';
import { LoadingSpinner, SkeletonBlock } from '../components/LoadingSpinner';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';

const COLORS = ['#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#EF4444', '#06B6D4', '#EC4899', '#84CC16'];

export default function PortfolioPage() {
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading]     = useState(true);
  const [addOpen, setAddOpen]     = useState(false);
  const [form, setForm] = useState({ ticker: '', shares: '', purchase_price: '', purchase_date: '' });

  const fetch = async () => {
    setLoading(true);
    try {
      const res = await portfolioAPI.get();
      setPortfolio(res.data?.data);
    } catch { toast.error('Failed to load portfolio. Are you logged in?'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await portfolioAPI.add({ ...form, shares: Number(form.shares), purchase_price: Number(form.purchase_price) });
      toast.success(`Added ${form.ticker} to portfolio!`);
      setForm({ ticker: '', shares: '', purchase_price: '', purchase_date: '' });
      setAddOpen(false);
      fetch();
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed to add holding.'); }
  };

  const handleRemove = async (id) => {
    if (!confirm('Remove this holding?')) return;
    try {
      await portfolioAPI.remove(id);
      toast.success('Removed holding.');
      fetch();
    } catch { toast.error('Failed to remove.'); }
  };

  const p = portfolio;
  const allocationData = p?.allocation
    ? Object.entries(p.allocation).map(([name, value]) => ({ name: name.replace('.NS', ''), value }))
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-100 flex items-center gap-2">
            <BriefcaseBusiness className="text-emerald-400" size={24} /> My Portfolio
          </h1>
          <p className="text-slate-400 text-sm mt-1">Track your NSE stock holdings and P&L</p>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-white rounded-xl text-sm font-semibold transition-all"
        >
          <Plus size={16} /> Add Holding
        </button>
      </div>

      {loading ? <SkeletonBlock h="h-60" /> : !p ? (
        <div className="text-center py-20 text-slate-500">No portfolio data. Add your first holding!</div>
      ) : (
        <>
          {/* Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Invested',      val: `₹${p.total_invested?.toLocaleString('en-IN', { minimumFractionDigits: 0 })}`, color: 'text-slate-100' },
              { label: 'Current Value', val: `₹${p.total_current?.toLocaleString('en-IN',  { minimumFractionDigits: 0 })}`, color: 'text-blue-400' },
              { label: 'Total P&L',     val: `${p.total_profit >= 0 ? '+' : ''}₹${Math.abs(p.total_profit)?.toLocaleString('en-IN', { minimumFractionDigits: 0 })}`, color: p.total_profit >= 0 ? 'text-emerald-400' : 'text-red-400' },
              { label: 'Total ROI',     val: `${p.total_roi_pct >= 0 ? '+' : ''}${p.total_roi_pct?.toFixed(2)}%`, color: p.total_roi_pct >= 0 ? 'text-emerald-400' : 'text-red-400' },
            ].map(({ label, val, color }) => (
              <div key={label} className="glass-card p-4">
                <div className={`text-xl font-bold ${color}`}>{val}</div>
                <div className="text-xs text-slate-400 mt-1">{label}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            {/* Holdings Table */}
            <div className="lg:col-span-2 glass-card p-5 overflow-x-auto">
              <h2 className="text-sm font-bold text-slate-200 mb-4">Holdings</h2>
              {p.holdings?.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-500">
                  <BriefcaseBusiness size={48} className="mb-4 opacity-30" />
                  <p>No holdings yet. Click "Add Holding" to get started.</p>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-slate-500 border-b border-slate-700">
                      {['Stock', 'Shares', 'Buy Price', 'Current', 'Invested', 'P&L', 'ROI', ''].map(h => (
                        <th key={h} className="text-left pb-2 pr-3 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {p.holdings?.map(h => (
                      <tr key={h.id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                        <td className="py-3 pr-3 font-semibold text-slate-200">{h.ticker.replace('.NS', '')}</td>
                        <td className="py-3 pr-3 text-slate-400">{h.shares}</td>
                        <td className="py-3 pr-3 text-slate-400">₹{h.purchase_price?.toFixed(2)}</td>
                        <td className="py-3 pr-3 text-slate-200">₹{h.current_price?.toFixed(2)}</td>
                        <td className="py-3 pr-3 text-slate-400">₹{h.invested?.toLocaleString('en-IN', { minimumFractionDigits: 0 })}</td>
                        <td className={`py-3 pr-3 font-semibold ${h.profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {h.profit >= 0 ? '+' : ''}₹{Math.abs(h.profit)?.toLocaleString('en-IN', { minimumFractionDigits: 0 })}
                        </td>
                        <td className={`py-3 pr-3 font-semibold ${h.roi_pct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {h.roi_pct >= 0 ? '+' : ''}{h.roi_pct?.toFixed(1)}%
                        </td>
                        <td className="py-3">
                          <button onClick={() => handleRemove(h.id)} className="p-1.5 text-slate-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all">
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Allocation Pie */}
            {allocationData.length > 0 && (
              <div className="glass-card p-5">
                <h2 className="text-sm font-bold text-slate-200 mb-4">Allocation</h2>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={allocationData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={50}>
                      {allocationData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={v => `${v}%`} contentStyle={{ background: '#1E293B', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-3">
                  {allocationData.map((d, i) => (
                    <div key={d.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="text-slate-300">{d.name}</span>
                      </div>
                      <span className="text-slate-400">{d.value}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Add Holding Modal */}
      {addOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setAddOpen(false)}>
          <div className="glass-card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-slate-100 mb-5">Add Stock Holding</h2>
            <form onSubmit={handleAdd} className="space-y-4">
              {[
                { name: 'ticker', label: 'Ticker (e.g. TCS.NS)', type: 'text', placeholder: 'TCS.NS', required: true },
                { name: 'shares', label: 'Number of Shares', type: 'number', placeholder: '10', min: '1', required: true },
                { name: 'purchase_price', label: 'Purchase Price (₹)', type: 'number', placeholder: '3500.00', step: '0.01', min: '0.01', required: true },
                { name: 'purchase_date', label: 'Purchase Date', type: 'date', required: true },
              ].map(({ name, label, ...rest }) => (
                <div key={name}>
                  <label className="text-xs text-slate-400 block mb-1">{label}</label>
                  <input
                    name={name} value={form[name]} onChange={e => setForm(f => ({ ...f, [name]: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-emerald-500/60"
                    {...rest}
                  />
                </div>
              ))}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setAddOpen(false)} className="flex-1 py-2.5 text-slate-400 border border-slate-700 rounded-xl text-sm hover:bg-slate-800">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-xl text-sm transition-all">Add</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
