import { Link } from 'react-router-dom';
import { Brain, TrendingUp, Shield, MessageCircle, BarChart2, Bell, ChevronRight, Zap } from 'lucide-react';

const features = [
  { icon: TrendingUp,    title: 'AI Recommendations',    desc: 'BUY / SELL / HOLD signals with plain-English explanations powered by Random Forest ML.' },
  { icon: BarChart2,     title: 'Technical Analysis',    desc: 'MA5/MA20, RSI, MACD, Bollinger Bands — all visualised in real-time interactive charts.' },
  { icon: Shield,        title: 'Risk Profiling',        desc: 'Volatility, Sharpe ratio, max drawdown, and stop-loss suggestions per stock.' },
  { icon: MessageCircle, title: 'Bilingual Assistant',   desc: 'Ask questions in English, Tamil, or Hindi. Get answers in the same language.' },
  { icon: Zap,           title: 'What-If Scenarios',     desc: 'Conditional analysis: understand how your recommendation could change.' },
  { icon: Bell,          title: 'Price Alerts',          desc: 'Set threshold alerts. Get in-app notifications when stocks cross your target.' },
];

const stocks = ['TCS', 'RELIANCE', 'HDFC', 'INFY', 'ICICI', 'TATA', 'WIPRO', 'BAJAJ'];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden w-full flex flex-col items-center">
      {/* Hero */}
      <section className="relative overflow-hidden pt-24 pb-28 w-full flex justify-center">
        {/* Glow orbs */}
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-40 right-1/4 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full max-w-3xl px-6 flex flex-col items-center text-center relative z-10 fade-in" style={{ marginLeft: 'auto', marginRight: 'auto' }}>
          <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-4 py-1.5 text-sm text-emerald-400 font-medium mb-6">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse-green" />
            NSE India • Live AI Analysis
          </div>

          <h1 className="text-5xl sm:text-6xl font-extrabold leading-tight mb-6">
            <span className="text-gradient">Smart Stock</span>
            <br />
            <span className="text-slate-100">Decision System</span>
          </h1>

          <p className="text-lg text-slate-400 max-w-2xl mb-10 leading-relaxed mx-auto" style={{ marginLeft: 'auto', marginRight: 'auto' }}>
            AI-powered stock analysis platform for Indian NSE stocks.
            Get explainable BUY/SELL/HOLD recommendations backed by machine learning,
            technical indicators, and news sentiment — in English, Tamil, or Hindi.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-2xl transition-all shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:-translate-y-0.5 text-base"
            >
              Get Started Free <ChevronRight size={18} />
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-2xl border border-slate-700 transition-all text-base"
            >
              View Dashboard
            </Link>
          </div>

          {/* Ticker strip */}
          <div className="flex items-center justify-center flex-wrap gap-2 mt-12">
            {stocks.map(s => (
              <span key={s} className="text-xs text-slate-500 bg-slate-800/60 px-3 py-1 rounded-full border border-slate-700">
                {s}.NS
              </span>
            ))}
            <span className="text-xs text-slate-500">+12 more</span>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="pb-24 w-full flex justify-center">
        <div className="w-full max-w-5xl px-6" style={{ marginLeft: 'auto', marginRight: 'auto' }}>
          <h2 className="text-3xl font-bold text-center text-slate-100 mb-2">Everything you need to invest smarter</h2>
          <p className="text-slate-400 text-center mb-12">Powered by scikit-learn, TextBlob, VADER, and real NSE data</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="glass-card p-6 hover-lift group">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Icon size={22} className="text-emerald-400" />
                </div>
                <h3 className="font-bold text-slate-100 mb-2">{title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-24 w-full flex justify-center">
        <div className="w-full max-w-3xl px-6" style={{ marginLeft: 'auto', marginRight: 'auto' }}>
          <div className="glass-card p-10 text-center" style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.1), rgba(59,130,246,0.1))', marginLeft: 'auto', marginRight: 'auto' }}>
            <Brain size={40} className="text-emerald-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-slate-100 mb-3">Ready to make smarter decisions?</h2>
            <p className="text-slate-400 mb-6">Join the platform built for college demo, learning, and beyond.</p>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-8 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-bold rounded-xl transition-all"
            >
              Start Analysing <ChevronRight size={16} />
            </Link>
            <p className="text-xs text-slate-600 mt-4">⚠️ Educational project only — not financial advice.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
