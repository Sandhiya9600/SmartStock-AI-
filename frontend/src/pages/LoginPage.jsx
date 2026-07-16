import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Brain, Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading]   = useState(false);
  const [showPw, setShowPw]     = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      console.error("Login failed:", err);
      const errMsg = err.response?.data?.detail || "Could not connect to the backend server. Make sure it is running.";
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login('guest@example.com', 'guest123');
      toast.success('Logged in as Guest!');
      navigate('/dashboard');
    } catch (err) {
      console.error("Guest login failed:", err);
      const errMsg = err.response?.data?.detail || "Failed to log in as guest. Please make sure the backend is running.";
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 animated-gradient-bg">
      {/* Background glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-blue-500/10 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-xl fade-in relative z-10">
        {/* Card */}
        <div className="glass-card p-10 sm:p-12">
          {/* Logo */}
          <div className="flex flex-col items-center mb-10">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/30">
              <Brain size={30} className="text-white" />
            </div>
            <h1 className="text-3xl font-extrabold text-gradient">StockSense AI</h1>
            <p className="text-slate-400 text-base mt-2">Sign in to your account</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-sm font-medium text-slate-400 mb-1.5 block">Email</label>
              <div className="relative">
                <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="email" name="email" value={form.email} onChange={handleChange} required
                  placeholder="you@example.com"
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-10 pr-4 h-12 text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/30 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-400 mb-1.5 block">Password</label>
              <div className="relative">
                <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type={showPw ? 'text' : 'password'} name="password" value={form.password} onChange={handleChange} required
                  placeholder="Min. 6 characters"
                  className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-10 pr-10 h-12 text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/30 transition-all"
                />
                <button type="button" onClick={() => setShowPw(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-2 text-xs text-red-400">
                {error}
              </div>
            )}

            <button
              type="submit" disabled={loading}
              className="w-full flex items-center justify-center gap-2 h-12 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-white font-bold text-base rounded-xl transition-all mt-4"
            >
              {loading ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>Sign In <ArrowRight size={16} /></>
              )}
            </button>

            <button
              type="button"
              onClick={handleGuestLogin}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 h-12 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-semibold text-base rounded-xl transition-all mt-3"
            >
              Continue as Guest
            </button>
          </form>

          <div className="mt-8 text-center">
            <Link
              to="/signup"
              className="text-sm text-slate-400 hover:text-emerald-400 transition-colors"
            >
              Don't have an account? Sign up free
            </Link>
          </div>

          {/* Demo hint */}
          <div className="mt-5 p-4 bg-slate-800/60 rounded-xl border border-slate-700/50">
            <p className="text-xs text-slate-500 text-center">
              Demo: click 'Continue as Guest' to log in instantly via the backend database.
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-slate-600 mt-4">
          ⚠️ Educational project only — not financial advice
        </p>
      </div>
    </div>
  );
}
