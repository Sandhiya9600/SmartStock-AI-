import Chart from 'react-apexcharts';
import { useState } from 'react';

const PERIODS = ['1mo', '3mo', '6mo', '1y'];

export default function PriceChart({ ticker, series, onPeriodChange }) {
  const [activePeriod, setActivePeriod] = useState('3mo');

  if (!series?.dates?.length) {
    return (
      <div className="h-64 flex items-center justify-center text-slate-500 text-sm">
        No chart data available
      </div>
    );
  }

  const firstClose = series.close?.[0] || 0;
  const lastClose  = series.close?.[series.close?.length - 1] || 0;
  const isUp = lastClose >= firstClose;
  const color = isUp ? '#10B981' : '#EF4444';

  const handlePeriod = (p) => {
    setActivePeriod(p);
    onPeriodChange?.(p);
  };

  const chartOptions = {
    chart: {
      type: 'area',
      background: 'transparent',
      toolbar: { show: false },
      animations: {
        enabled: true,
        easing: 'easeinout',
        speed: 800,
        dynamicAnimation: { enabled: true, speed: 350 }
      },
      fontFamily: 'Inter, sans-serif'
    },
    colors: [color, '#3B82F6', '#8B5CF6'],
    dataLabels: { enabled: false },
    stroke: {
      curve: 'smooth',
      width: [2, 1.5, 1.5],
      dashArray: [0, 4, 4]
    },
    fill: {
      type: ['gradient', 'solid', 'solid'],
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.35,
        opacityTo: 0.05,
        stops: [0, 100]
      }
    },
    xaxis: {
      categories: series.dates,
      type: 'datetime',
      labels: {
        style: { colors: '#64748b' },
        datetimeUTC: false,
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
          return `₹${val >= 1000 ? (val / 1000).toFixed(1) + 'k' : val.toFixed(0)}`;
        }
      }
    },
    grid: {
      borderColor: 'rgba(255, 255, 255, 0.05)',
      strokeDashArray: 3,
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: true } }
    },
    theme: { mode: 'dark' },
    tooltip: {
      theme: 'dark',
      y: {
        formatter: (val) => `₹${val?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      }
    },
    legend: { show: false }
  };

  const chartSeries = [
    { name: 'Close Price', data: series.close || [] },
    { name: 'MA5', data: series.ma5 || [] },
    { name: 'MA20', data: series.ma20 || [] }
  ];

  return (
    <div>
      {/* Period Buttons */}
      <div className="flex gap-2 mb-4">
        {PERIODS.map(p => (
          <button
            key={p}
            onClick={() => handlePeriod(p)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activePeriod === p
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
            }`}
          >
            {p === '1mo' ? '1M' : p === '3mo' ? '3M' : p === '6mo' ? '6M' : '1Y'}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-3 text-xs text-slate-500">
          <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-blue-400 inline-block rounded" /> MA5</span>
          <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-purple-400 inline-block rounded" /> MA20</span>
        </div>
      </div>

      <div className="h-[300px]">
        <Chart options={chartOptions} series={chartSeries} type="area" height="100%" width="100%" />
      </div>
    </div>
  );
}
