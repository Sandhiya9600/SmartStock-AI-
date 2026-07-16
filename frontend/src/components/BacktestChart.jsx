import Chart from 'react-apexcharts';

export default function BacktestChart({ data }) {
  if (!data?.equity_curve?.dates?.length) {
    return (
      <div className="h-40 flex items-center justify-center text-slate-500 text-sm">
        Run a backtest to see the equity curve
      </div>
    );
  }

  const { equity_curve, strategy_return, buyhold_return, win_rate, total_trades, max_drawdown } = data;

  const chartOptions = {
    chart: {
      type: 'area',
      background: 'transparent',
      toolbar: { show: false },
      animations: {
        enabled: true,
        easing: 'easeinout',
        speed: 800
      },
      fontFamily: 'Inter, sans-serif'
    },
    colors: ['#10B981', '#3B82F6'],
    dataLabels: { enabled: false },
    stroke: {
      curve: 'smooth',
      width: 2
    },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.3,
        opacityTo: 0.05,
        stops: [0, 100]
      }
    },
    xaxis: {
      categories: equity_curve.dates,
      type: 'datetime',
      labels: {
        style: { colors: '#64748b' },
        datetimeUTC: false
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
      tooltip: { enabled: false }
    },
    yaxis: {
      labels: {
        style: { colors: '#64748b' },
        formatter: (val) => {
          if (val === undefined || val === null) return '';
          return `₹${(val / 1000).toFixed(0)}k`;
        }
      }
    },
    grid: {
      borderColor: 'rgba(255, 255, 255, 0.05)',
      strokeDashArray: 3
    },
    theme: { mode: 'dark' },
    tooltip: {
      theme: 'dark',
      y: {
        formatter: (val) => `₹${val?.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
      }
    },
    legend: {
      show: true,
      position: 'top',
      horizontalAlign: 'right',
      labels: { colors: '#94A3B8' }
    }
  };

  const chartSeries = [
    { name: 'Strategy', data: equity_curve.strategy || [] },
    { name: 'Buy & Hold', data: equity_curve.buyhold || [] }
  ];

  return (
    <div>
      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Strategy Return', value: `${strategy_return > 0 ? '+' : ''}${strategy_return?.toFixed(1)}%`, color: strategy_return > 0 ? 'text-emerald-400' : 'text-red-400' },
          { label: 'Buy & Hold',      value: `${buyhold_return > 0 ? '+' : ''}${buyhold_return?.toFixed(1)}%`,   color: buyhold_return > 0 ? 'text-blue-400' : 'text-red-400' },
          { label: 'Win Rate',        value: `${win_rate?.toFixed(1)}%`,   color: 'text-amber-400' },
          { label: 'Total Trades',    value: total_trades,                  color: 'text-slate-300' },
        ].map((s, i) => (
          <div key={i} className="bg-slate-800/60 rounded-xl p-3 text-center">
            <div className={`text-lg font-bold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-slate-500">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="h-[240px]">
        <Chart options={chartOptions} series={chartSeries} type="area" height="100%" width="100%" />
      </div>
    </div>
  );
}
