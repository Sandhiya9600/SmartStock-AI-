import { useState, useRef } from 'react';
import { MessageCircle, Send, Globe, Bot, User } from 'lucide-react';
import { assistantAPI } from '../services/api';
import toast from 'react-hot-toast';

const EXAMPLES = [
  { lang: '🇬🇧 English', query: 'Should I buy TCS today?' },
  { lang: '🇮🇳 Tamil',   query: 'TCS பங்கை வாங்கலாமா?' },
  { lang: '🇮🇳 Hindi',   query: 'क्या मुझे आज TCS खरीदना चाहिए?' },
];

const LANG_LABELS = { en: '🇬🇧 English', ta: '🇮🇳 Tamil', hi: '🇮🇳 Hindi' };

export default function AssistantPage() {
  const [messages, setMessages] = useState([
    {
      id: 1, role: 'bot',
      text: 'Hello! I\'m your StockSense AI assistant.\n\nYou can ask me stock questions in English, Tamil (தமிழ்), or Hindi (हिंदी).\n\nExamples:\n• "Should I buy TCS today?"\n• "TCS பங்கை வாங்கலாமா?"\n• "क्या मुझे TCS खरीदना चाहिए?"',
      lang: 'en'
    }
  ]);
  const [input, setInput]     = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  const sendMessage = async (q) => {
    const query = (q || input).trim();
    if (!query) return;
    setInput('');

    const userMsg = { id: Date.now(), role: 'user', text: query };
    setMessages(m => [...m, userMsg]);

    setLoading(true);
    try {
      const res = await assistantAPI.query(query);
      const d   = res.data?.data;
      const botMsg = {
        id: Date.now() + 1,
        role: 'bot',
        text: d?.response || 'Sorry, I could not process your question.',
        lang: d?.detected_language,
        ticker: d?.ticker_found,
      };
      setMessages(m => [...m, botMsg]);
    } catch {
      setMessages(m => [...m, { id: Date.now() + 1, role: 'bot', text: 'Sorry, I could not connect to the server. Please ensure the backend is running.' }]);
    } finally {
      setLoading(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 fade-in">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
          <MessageCircle size={18} className="text-white" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-slate-100">Bilingual Stock Assistant</h1>
          <p className="text-sm text-slate-400">Ask in <span className="text-emerald-400">English</span>, <span className="text-orange-400">Tamil</span>, or <span className="text-blue-400">Hindi</span></p>
        </div>
        <div className="ml-auto flex items-center gap-1 text-xs text-slate-500 bg-slate-800/60 px-3 py-1.5 rounded-full border border-slate-700">
          <Globe size={12} /> 3 Languages
        </div>
      </div>

      {/* Language examples */}
      <div className="flex flex-wrap gap-2 mb-5">
        {EXAMPLES.map(({ lang, query }) => (
          <button
            key={lang}
            onClick={() => sendMessage(query)}
            className="text-xs px-3 py-1.5 bg-slate-800/60 border border-slate-700 rounded-full text-slate-300 hover:border-blue-500/40 hover:text-blue-400 transition-all"
          >
            {lang}: &ldquo;{query}&rdquo;
          </button>
        ))}
      </div>

      {/* Chat window */}
      <div className="glass-card p-4 h-[460px] overflow-y-auto flex flex-col gap-3 mb-4" style={{ scrollBehavior: 'smooth' }}>
        {messages.map(msg => (
          <div key={msg.id} className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'bot' ? 'bg-gradient-to-br from-blue-500 to-purple-600' : 'bg-gradient-to-br from-emerald-500 to-teal-600'}`}>
              {msg.role === 'bot' ? <Bot size={14} className="text-white" /> : <User size={14} className="text-white" />}
            </div>
            <div className={`max-w-[80%] ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
              {msg.lang && msg.role === 'bot' && (
                <span className="text-xs text-slate-600">{LANG_LABELS[msg.lang] || msg.lang}</span>
              )}
              <div className={`rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                msg.role === 'bot'
                  ? 'bg-slate-800/80 text-slate-200 rounded-tl-none'
                  : 'bg-emerald-500/20 text-emerald-100 rounded-tr-none border border-emerald-500/20'
              }`}>
                {msg.text}
              </div>
              {msg.ticker && (
                <span className="text-xs text-slate-500">Analysed: {msg.ticker}</span>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <Bot size={14} className="text-white" />
            </div>
            <div className="bg-slate-800/80 rounded-2xl rounded-tl-none px-4 py-3">
              <div className="flex gap-1">
                {[0,1,2].map(i => (
                  <span key={i} className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex gap-3">
        <textarea
          value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKey}
          placeholder="Ask about any NSE stock in English, Tamil, or Hindi... (Enter to send)"
          rows={2}
          className="flex-1 bg-slate-800/80 border border-slate-700 rounded-2xl px-4 py-3 text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all resize-none"
        />
        <button
          onClick={() => sendMessage()} disabled={!input.trim() || loading}
          className="w-12 h-12 self-end bg-blue-500 hover:bg-blue-400 disabled:opacity-40 rounded-2xl flex items-center justify-center transition-all"
        >
          <Send size={17} className="text-white" />
        </button>
      </div>
      <p className="text-xs text-slate-600 text-center mt-2">⚠️ Educational only — not financial advice</p>
    </div>
  );
}
