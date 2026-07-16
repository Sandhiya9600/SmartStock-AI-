export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-800 py-8 px-6">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-400">StockSense AI</span>
          <span>•</span>
          <span>Smart Stock Decision System</span>
        </div>
        <div className="text-center">
          ⚠️ <span className="text-amber-500/80 font-medium">Educational project only — not financial advice.</span>
          &nbsp;Always consult a registered financial advisor before investing.
        </div>
        <div className="text-slate-600">© 2026 • NSE India Data</div>
      </div>
    </footer>
  );
}
