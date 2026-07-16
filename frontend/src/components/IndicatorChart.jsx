import Chart from 'react-apexcharts';

// ── RSI Gauge ──────────────────────────────────────────────────────────────
export function RSIChart({ series }) {
  if (!series?.dates?.length) return null;

  const data = series.dates.map((d, i) => ({
    date: d,
    rsi:  series.rsi?.[i],
  })).filter(d => d.rsi != null);

  const chartOptions = {
    chart: {
      type: 'line',
      background: 'transparent',
      toolbar: { show: false },
      animations: { enabled: false },
      fontFamily: 'Inter, sans-serif'
    },
    colors: ['#F59E0B'],
    stroke: { curve: 'smooth', width: 2 },
    xaxis: {
      categories: data.map(d => d.date),
      type: 'datetime',
      labels: { style: { colors: '#64748b' }, datetimeUTC: false },
      axisBorder: { show: false },
      axisTicks: { show: false },
      tooltip: { enabled: false }
    },
    yaxis: {
      min: 0,
      max: 100,
      tickAmount: 4,
      labels: { style: { colors: '#64748b' } }
    },
    grid: {
      borderColor: 'rgba(255, 255, 255, 0.05)',
      strokeDashArray: 3
    },
    annotations: {
      yaxis: [
        { y: 70, borderColor: '#EF4444', strokeDashArray: 4, label: { text: '70', style: { color: '#EF4444', background: 'transparent' } } },
        { y: 30, borderColor: '#10B981', strokeDashArray: 4, label: { text: '30', style: { color: '#10B981', background: 'transparent' } } }
      ]
    },
    theme: { mode: 'dark' },
    tooltip: { theme: 'dark' },
    dataLabels: { enabled: false }
  };

  const chartSeries = [{ name: 'RSI', data: data.map(d => d.rsi) }];

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-semibold text-slate-300">RSI (14)</h4>
        {data.length > 0 && (
          <span className={`text-sm font-bold ${
            data[data.length-1].rsi > 70 ? 'text-red-400' :
            data[data.length-1].rsi < 30 ? 'text-emerald-400' : 'text-amber-400'
          }`}>
            {data[data.length-1].rsi?.toFixed(1)}
          </span>
        )}
      </div>
      <div className="h-[120px]">
        <Chart options={chartOptions} series={chartSeries} type="line" height="100%" width="100%" />
      </div>
    </div>
  );
}

// ── MACD Chart ─────────────────────────────────────────────────────────────
export function MACDChart({ series }) {
  if (!series?.dates?.length) return null;

  const data = series.dates.map((d, i) => ({
    date:     d,
    macd:     series.macd?.[i],
    signal:   series.signal?.[i],
    hist:     series.macd_hist?.[i],
  })).filter(d => d.macd != null).slice(-60);

  const chartOptions = {
    chart: {
      type: 'line',
      background: 'transparent',
      toolbar: { show: false },
      animations: { enabled: false },
      fontFamily: 'Inter, sans-serif'
    },
    colors: ['#3B82F6', '#F97316', '#10B981'],
    stroke: {
      curve: 'smooth',
      width: [2, 2, 0] // 0 width for the bar chart
    },
    plotOptions: {
      bar: {
        columnWidth: '80%',
        colors: {
          ranges: [
            { from: -100000, to: 0, color: '#EF4444' },
            { from: 0.0001, to: 100000, color: '#10B981' }
          ]
        }
      }
    },
    xaxis: {
      categories: data.map(d => d.date),
      type: 'datetime',
      labels: { style: { colors: '#64748b' }, datetimeUTC: false },
      axisBorder: { show: false },
      axisTicks: { show: false },
      tooltip: { enabled: false }
    },
    yaxis: {
      labels: { style: { colors: '#64748b' }, formatter: (v) => v?.toFixed(2) }
    },
    grid: {
      borderColor: 'rgba(255, 255, 255, 0.05)',
      strokeDashArray: 3
    },
    theme: { mode: 'dark' },
    tooltip: { theme: 'dark' },
    dataLabels: { enabled: false },
    legend: { show: false }
  };

  const chartSeries = [
    { name: 'MACD', type: 'line', data: data.map(d => d.macd) },
    { name: 'Signal', type: 'line', data: data.map(d => d.signal) },
    { name: 'Histogram', type: 'bar', data: data.map(d => d.hist) }
  ];

  return (
    <div>
      <div className="flex items-center gap-4 mb-3">
        <h4 className="text-sm font-semibold text-slate-300">MACD</h4>
        <span className="flex items-center gap-1 text-xs text-slate-500"><span className="w-3 h-0.5 bg-blue-400 inline-block rounded" /> MACD</span>
        <span className="flex items-center gap-1 text-xs text-slate-500"><span className="w-3 h-0.5 bg-orange-400 inline-block rounded" /> Signal</span>
      </div>
      <div className="h-[120px]">
        <Chart options={chartOptions} series={chartSeries} type="line" height="100%" width="100%" />
      </div>
    </div>
  );
}
