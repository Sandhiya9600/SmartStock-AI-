import { useState, useEffect } from 'react';
import { Bell, Plus, Trash2, CheckCircle, Clock, TrendingUp, TrendingDown, Volume2 } from 'lucide-react';
import { alertsAPI } from '../services/api';
import { SkeletonBlock } from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

export default function AlertsPage() {
  const [alerts, setAlerts]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ ticker: '', target_price: '', direction: 'above' });

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const res = await alertsAPI.get();
      setAlerts(res.data?.data || []);
    } catch { toast.error('Failed to load alerts.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { 
    fetchAlerts(); 
    if ('Notification' in window && Notification.permission !== 'denied') {
      Notification.requestPermission();
    }
    const interval = setInterval(fetchAlerts, 15000);
    return () => clearInterval(interval);
  }, []);

  const active    = alerts.filter(a => !a.triggered);
  const triggered = alerts.filter(a => a.triggered);

  // Web Speech API Integration
  useEffect(() => {
    if (!loading && triggered.length > 0) {
      const announced = JSON.parse(localStorage.getItem('announcedAlerts') || '[]');
      let newAlerts = false;
      
      triggered.forEach(a => {
        if (!announced.includes(a.id)) {
          newAlerts = true;
          const text = `Price Alert. ${a.ticker.replace('.NS', '')} went ${a.direction} your target price of ${a.target_price} rupees.`;
          const msg = new SpeechSynthesisUtterance(text);
          window.speechSynthesis.speak(msg);
          
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('StockSense AI Alert', { body: text });
          }
          announced.push(a.id);
        }
      });

      if (newAlerts) {
        localStorage.setItem('announcedAlerts', JSON.stringify(announced));
      }
    }
  }, [triggered, loading]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await alertsAPI.create({ ...form, target_price: Number(form.target_price) });
      toast.success(`Alert set: ${form.ticker} ${form.direction} ₹${form.target_price}`);
      setForm({ ticker: '', target_price: '', direction: 'above' });
      setAddOpen(false);
      fetchAlerts();
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed to create alert.'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this alert?')) return;
    try {
      await alertsAPI.delete(id);
      toast.success('Alert deleted.');
      fetchAlerts();
    } catch { toast.error('Failed to delete.'); }
  };


  return (
    <div className="max-w-4xl mx-auto px-4 py-8 fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-100 flex items-center gap-2">
            <Bell className="text-amber-400" size={24} /> Price Alerts
          </h1>
          <p className="text-slate-400 text-sm mt-1">Get notified when stocks cross your target price</p>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-white rounded-xl text-sm font-semibold transition-all"
        >
          <Plus size={16} /> New Alert
        </button>
      </div>

      {loading ? <SkeletonBlock h="h-40" /> : (
        <>
          {/* Triggered alerts */}
          {triggered.length > 0 && (
            <div className="mb-8">
              <h2 className="text-sm font-bold text-emerald-400 mb-3 flex items-center gap-2">
                <CheckCircle size={14} /> Triggered ({triggered.length})
              </h2>
              <div className="space-y-3">
                {triggered.map(a => (
                  <div key={a.id} className="glass-card p-4 border border-emerald-500/20 bg-emerald-500/5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                        {a.direction === 'above' ? <TrendingUp size={14} className="text-emerald-400" /> : <TrendingDown size={14} className="text-red-400" />}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-100">{a.ticker.replace('.NS', '')} went {a.direction} ₹{a.target_price}</div>
                        <div className="text-xs text-slate-400">Triggered: {a.triggered_at?.slice(0, 16).replace('T', ' ')}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => {
                          const msg = new SpeechSynthesisUtterance(`Alert triggered. ${a.ticker.replace('.NS', '')} went ${a.direction} your target of ${a.target_price} rupees.`);
                          window.speechSynthesis.speak(msg);
                        }} 
                        className="p-1.5 text-slate-600 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-all"
                        title="Replay Announcer"
                      >
                        <Volume2 size={15} />
                      </button>
                      <button onClick={() => handleDelete(a.id)} className="p-1.5 text-slate-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active alerts */}
          <div>
            <h2 className="text-sm font-bold text-slate-400 mb-3 flex items-center gap-2">
              <Clock size={14} /> Active Alerts ({active.length})
            </h2>
            {active.length === 0 ? (
              <div className="glass-card p-10 text-center text-slate-500">
                <Bell size={32} className="mx-auto mb-3 opacity-30" />
                <p>No active alerts. Create one to get notified when a stock hits your target!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {active.map(a => (
                  <div key={a.id} className="glass-card p-4 flex items-center justify-between hover:border-slate-600 transition-all">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${a.direction === 'above' ? 'bg-emerald-500/20' : 'bg-red-500/20'}`}>
                        {a.direction === 'above' ? <TrendingUp size={14} className="text-emerald-400" /> : <TrendingDown size={14} className="text-red-400" />}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-100">
                          {a.ticker.replace('.NS', '')} <span className="text-slate-400 font-normal">{a.direction}</span> ₹{a.target_price}
                        </div>
                        <div className="text-xs text-slate-500">Created: {a.created_at?.slice(0, 10)}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-1 rounded-full ${a.direction === 'above' ? 'text-emerald-400 bg-emerald-500/10' : 'text-red-400 bg-red-500/10'}`}>
                        {a.direction === 'above' ? '↑ ABOVE' : '↓ BELOW'}
                      </span>
                      <button onClick={() => handleDelete(a.id)} className="p-1.5 text-slate-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Add Alert Modal */}
      {addOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setAddOpen(false)}>
          <div className="glass-card p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-slate-100 mb-5 flex items-center gap-2">
              <Bell size={18} className="text-amber-400" /> Create Price Alert
            </h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Ticker (e.g. TCS.NS)</label>
                <input value={form.ticker} onChange={e => setForm(f => ({ ...f, ticker: e.target.value }))} required placeholder="TCS.NS"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-amber-500/60" />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Target Price (₹)</label>
                <input type="number" step="0.01" min="0.01" value={form.target_price} onChange={e => setForm(f => ({ ...f, target_price: e.target.value }))} required placeholder="3500.00"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-amber-500/60" />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Alert When Price Goes</label>
                <div className="flex gap-3">
                  {['above', 'below'].map(d => (
                    <button key={d} type="button" onClick={() => setForm(f => ({ ...f, direction: d }))}
                      className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border transition-all ${form.direction === d ? (d === 'above' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' : 'bg-red-500/20 text-red-400 border-red-500/40') : 'text-slate-400 border-slate-700'}`}>
                      {d === 'above' ? '↑ Above' : '↓ Below'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setAddOpen(false)} className="flex-1 py-2.5 text-slate-400 border border-slate-700 rounded-xl text-sm hover:bg-slate-800">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-white font-bold rounded-xl text-sm transition-all">Set Alert</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
