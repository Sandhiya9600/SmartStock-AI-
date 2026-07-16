export function LoadingSpinner({ size = 'md', text = 'Loading...' }) {
  const sizeMap = { sm: 'h-4 w-4', md: 'h-8 w-8', lg: 'h-12 w-12' };
  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className={`${sizeMap[size]} border-2 border-slate-700 border-t-emerald-500 rounded-full animate-spin`} />
      {text && <p className="text-sm text-slate-400">{text}</p>}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="glass-card p-5">
      <div className="skeleton h-4 w-20 mb-3" />
      <div className="skeleton h-6 w-32 mb-2" />
      <div className="skeleton h-3 w-24" />
    </div>
  );
}

export function SkeletonBlock({ h = 'h-40' }) {
  return <div className={`skeleton ${h} w-full rounded-2xl`} />;
}
