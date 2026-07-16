import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { TrendingUp, LayoutDashboard, BriefcaseBusiness, Bell, MessageCircle, LogOut, Search, User, Menu, X, Brain } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { stocksAPI } from '../services/api';

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const [search, setSearch]       = useState('');
  const [results, setResults]     = useState([]);
  const [showSearch, setShowSearch] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { to: '/dashboard',  icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/portfolio',  icon: BriefcaseBusiness, label: 'Portfolio' },
    { to: '/assistant',  icon: MessageCircle,   label: 'Assistant' },
    { to: '/alerts',     icon: Bell,            label: 'Alerts' },
  ];

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (search.length >= 2) {
        try {
          const res = await stocksAPI.search(search);
          setResults(res.data?.data?.slice(0, 5) || []);
          setShowSearch(true);
        } catch { setResults([]); }
      } else {
        setResults([]);
        setShowSearch(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <nav className="sticky top-0 z-50 glass-card rounded-none border-x-0 border-t-0 px-4 sm:px-6 lg:px-8 py-3">
      <div className="w-full flex items-center justify-between gap-4">

        {/* Logo */}
        <Link to="/dashboard" className="flex items-center gap-2 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center">
            <Brain size={18} className="text-white" />
          </div>
          <span className="font-bold text-lg text-gradient hidden sm:block">StockSense AI</span>
        </Link>

        {/* Desktop Nav Links */}
        {isAuthenticated && (
          <div className="hidden md:flex items-center gap-4 mx-4">
            {navLinks.map(({ to, icon: Icon, label }) => (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  location.pathname === to
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 border border-transparent'
                }`}
              >
                <Icon size={16} />
                {label}
              </Link>
            ))}
          </div>
        )}

        {/* Search + User */}
        <div className="flex items-center gap-3 ml-auto">
          {isAuthenticated && (
            <div className="relative hidden sm:block">
              <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2 w-56">
                <Search size={15} className="text-slate-400 shrink-0" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  onBlur={() => setTimeout(() => setShowSearch(false), 200)}
                  placeholder="Search stocks..."
                  className="bg-transparent text-sm text-slate-200 outline-none placeholder-slate-500 w-full"
                />
              </div>
              {showSearch && results.length > 0 && (
                <div className="absolute top-full mt-2 w-72 glass-card p-2 shadow-xl z-50">
                  {results.map(r => (
                    <button
                      key={r.ticker}
                      onClick={() => { navigate(`/stock/${r.ticker}`); setSearch(''); setShowSearch(false); }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-700/50 transition-colors text-left"
                    >
                      <div>
                        <div className="text-sm font-semibold text-slate-100">{r.ticker}</div>
                        <div className="text-xs text-slate-400">{r.name}</div>
                      </div>
                      <span className="text-xs text-slate-500">{r.sector}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-2 px-4 py-2 shrink-0 rounded-xl bg-slate-800/60 border border-slate-700">
                <div className="w-7 h-7 shrink-0 rounded-full bg-gradient-to-br from-emerald-500 to-blue-500 flex items-center justify-center">
                  <User size={14} className="text-white" />
                </div>
                <span className="text-sm font-medium text-slate-200 whitespace-nowrap">{user?.name || 'User'}</span>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all text-sm"
              >
                <LogOut size={15} />
                <span className="hidden sm:block">Logout</span>
              </button>
            </div>
          ) : (
            <Link to="/login" className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-white rounded-xl text-sm font-semibold transition-colors">
              Get Started
            </Link>
          )}

          {/* Mobile menu toggle */}
          {isAuthenticated && (
            <button onClick={() => setMobileOpen(o => !o)} className="md:hidden p-2 text-slate-400">
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && isAuthenticated && (
        <div className="md:hidden pt-4 pb-2 border-t border-slate-700/50 mt-4 flex flex-col gap-1">
          {navLinks.map(({ to, icon: Icon, label }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm ${
                location.pathname === to ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-400'
              }`}
            >
              <Icon size={16} />{label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
