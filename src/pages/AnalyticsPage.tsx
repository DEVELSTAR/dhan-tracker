import { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, Calendar } from 'lucide-react';
import { api } from '../lib/api';
import type { ChartData } from '../types';

export default function AnalyticsPage() {
  const now = new Date();
  const [year, setYear] = useState<string>(String(now.getFullYear()));
  const [month, setMonth] = useState<string>(now.toISOString().slice(0, 7));
  const [data, setData] = useState<ChartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getChartData(year, month)
      .then((res) => {
        if (active) setData(res);
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [year, month]);

  const formatINR = (v: number) => `₹${Math.round(v).toLocaleString('en-IN')}`;

  const monthlySpikes = data?.monthlySpikes || [];
  const dailySpikes = data?.dailySpikes || [];

  const maxMonthVal = Math.max(
    1,
    ...monthlySpikes.map((m) => Math.max(m.expense, m.income))
  );
  const yearTotalExpense = monthlySpikes.reduce((s, m) => s + m.expense, 0);
  const yearTotalIncome = monthlySpikes.reduce((s, m) => s + m.income, 0);

  const maxDayVal = Math.max(1, ...dailySpikes.map((d) => d.expense));
  const monthTotalExpense = dailySpikes.reduce((s, d) => s + d.expense, 0);
  const activeDays = dailySpikes.filter((d) => d.expense > 0).length;
  const peakDay = dailySpikes.reduce(
    (best, d) => (d.expense > best.expense ? d : best),
    { day: 0, date: '', expense: 0, count: 0 }
  );

  // SVG viewBox is 1000x160 strictly covering the bar plot area (y=160 is exact baseline, y=8 is 100% top)
  const PLOT_HEIGHT = 160;
  const TOP_PAD = 8;
  const USABLE_H = PLOT_HEIGHT - TOP_PAD;

  const yearSvgPoints = monthlySpikes
    .map((m, idx) => {
      const x = ((idx + 0.5) / 12) * 1000;
      const y = PLOT_HEIGHT - (m.expense / maxMonthVal) * USABLE_H;
      return `${x},${y}`;
    })
    .join(' ');

  const daySvgPoints =
    dailySpikes.length > 0
      ? dailySpikes
          .map((d, idx) => {
            const x = ((idx + 0.5) / dailySpikes.length) * 1000;
            const y = PLOT_HEIGHT - (d.expense / maxDayVal) * USABLE_H;
            return `${x},${y}`;
          })
          .join(' ')
      : '';

  return (
    <div className="space-y-6">
      {/* Year View: Monthly Spikes */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Yearly Overview — Monthly Spikes ({year})
              </h2>
              <p className="text-xs text-slate-500">
                Click any month bar to inspect its day-wise spikes below. Total Expense:{' '}
                <strong className="text-rose-600">{formatINR(yearTotalExpense)}</strong> · Income:{' '}
                <strong className="text-emerald-700">{formatINR(yearTotalIncome)}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {(data?.years || [year]).map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => {
                  setYear(y);
                  setMonth(`${y}-${month.slice(5, 7)}`);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  year === y
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {y}
              </button>
            ))}
          </div>
        </div>

        {/* Fixed-height Tooltip Strip (no layout shift) */}
        <div className="mb-3 flex h-7 items-center gap-4 rounded-lg border border-slate-100 bg-slate-50 px-3 text-xs">
          {hoveredMonth !== null && monthlySpikes[hoveredMonth] ? (
            <>
              <span className="font-bold text-slate-800">
                {monthlySpikes[hoveredMonth].label} {year}
              </span>
              <span className="font-semibold text-rose-600">
                Expense: {formatINR(monthlySpikes[hoveredMonth].expense)}
              </span>
              <span className="font-semibold text-emerald-700">
                Income: {formatINR(monthlySpikes[hoveredMonth].income)}
              </span>
            </>
          ) : (
            <span className="text-slate-400">Hover over a month to see exact values</span>
          )}
        </div>

        {loading && !data ? (
          <div className="py-16 text-center text-sm text-slate-400">Loading chart...</div>
        ) : (
          <div>
            {/* Plot Area (strictly aligned bars + SVG) */}
            <div className="relative h-48 w-full">
              <svg
                viewBox={`0 0 1000 ${PLOT_HEIGHT}`}
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <line x1="0" y1={PLOT_HEIGHT - 1} x2="1000" y2={PLOT_HEIGHT - 1} stroke="#cbd5e1" strokeWidth="1.5" />
                <line x1="0" y1={PLOT_HEIGHT * 0.5} x2="1000" y2={PLOT_HEIGHT * 0.5} stroke="#f1f5f9" strokeDasharray="4 4" strokeWidth="1" />
                <line x1="0" y1={TOP_PAD} x2="1000" y2={TOP_PAD} stroke="#f1f5f9" strokeDasharray="4 4" strokeWidth="1" />
                {yearSvgPoints && (
                  <polyline
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={yearSvgPoints}
                  />
                )}
              </svg>

              <div className="relative z-10 grid h-full grid-cols-12 items-end gap-2 pt-2">
                {monthlySpikes.map((m, idx) => {
                  const expPct = (m.expense / maxMonthVal) * 100;
                  const incPct = (m.income / maxMonthVal) * 100;
                  const isSelected = m.month === month;
                  return (
                    <button
                      key={m.month}
                      type="button"
                      onClick={() => setMonth(m.month)}
                      onMouseEnter={() => setHoveredMonth(idx)}
                      onMouseLeave={() => setHoveredMonth(null)}
                      className={`group flex h-full items-end justify-center gap-1 rounded-t-lg px-1 transition ${
                        isSelected ? 'bg-indigo-50/70 ring-1 ring-indigo-300' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <div
                        style={{ height: `${expPct}%` }}
                        className={`w-3 rounded-t-sm transition-all sm:w-4 ${
                          isSelected
                            ? 'bg-indigo-600'
                            : 'bg-rose-400/85 group-hover:bg-rose-500'
                        }`}
                      />
                      <div
                        style={{ height: `${incPct}%` }}
                        className="w-2 rounded-t-sm bg-emerald-400/75 transition-all group-hover:bg-emerald-500 sm:w-3"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* X-Axis Labels */}
            <div className="mt-1.5 grid grid-cols-12 gap-2 text-center">
              {monthlySpikes.map((m) => (
                <span
                  key={m.month}
                  className={`text-[11px] font-medium ${
                    m.month === month ? 'font-bold text-indigo-700' : 'text-slate-500'
                  }`}
                >
                  {m.label}
                </span>
              ))}
            </div>

            <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-400" /> Monthly Expense
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-400" /> Monthly Income
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 bg-indigo-500" /> Expense Spike Line
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Month View: Day-wise Spikes */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-rose-500" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Monthly Breakdown — Day-wise Spikes ({month})
              </h2>
              <p className="text-xs text-slate-500">
                Month Total: <strong className="text-slate-900">{formatINR(monthTotalExpense)}</strong>
                {activeDays > 0 && (
                  <>
                    {' · '}Daily Avg (active days):{' '}
                    <strong className="text-slate-800">{formatINR(monthTotalExpense / activeDays)}</strong>
                  </>
                )}
                {peakDay.expense > 0 && (
                  <>
                    {' · '}Peak Day:{' '}
                    <strong className="text-rose-600">
                      {peakDay.date} ({formatINR(peakDay.expense)})
                    </strong>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5">
            <Calendar className="h-4 w-4 text-indigo-600" />
            <input
              type="month"
              value={month}
              onChange={(e) => {
                const nextMonth = e.target.value;
                setMonth(nextMonth);
                if (nextMonth.slice(0, 4) !== year) {
                  setYear(nextMonth.slice(0, 4));
                }
              }}
              className="text-xs font-semibold text-slate-800 outline-none"
            />
          </div>
        </div>

        {/* Fixed-height Tooltip Strip */}
        <div className="mb-3 flex h-7 items-center gap-4 rounded-lg border border-slate-100 bg-slate-50 px-3 text-xs">
          {hoveredDay !== null && dailySpikes[hoveredDay] ? (
            <>
              <span className="font-bold text-slate-800">{dailySpikes[hoveredDay].date}</span>
              <span className="font-semibold text-rose-600">
                Spent: {formatINR(dailySpikes[hoveredDay].expense)}
              </span>
              <span className="text-slate-500">{dailySpikes[hoveredDay].count} items</span>
            </>
          ) : (
            <span className="text-slate-400">Hover over any day to see exact spending</span>
          )}
        </div>

        {/* Plot Area (strictly aligned bars + SVG) */}
        <div className="relative h-48 w-full">
          <svg
            viewBox={`0 0 1000 ${PLOT_HEIGHT}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <line x1="0" y1={PLOT_HEIGHT - 1} x2="1000" y2={PLOT_HEIGHT - 1} stroke="#cbd5e1" strokeWidth="1.5" />
            <line x1="0" y1={PLOT_HEIGHT * 0.5} x2="1000" y2={PLOT_HEIGHT * 0.5} stroke="#f1f5f9" strokeDasharray="4 4" strokeWidth="1" />
            <line x1="0" y1={TOP_PAD} x2="1000" y2={TOP_PAD} stroke="#f1f5f9" strokeDasharray="4 4" strokeWidth="1" />
            {daySvgPoints && (
              <polyline
                fill="none"
                stroke="#f43f5e"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={daySvgPoints}
              />
            )}
          </svg>

          <div
            className="relative z-10 grid h-full items-end gap-1 pt-2"
            style={{ gridTemplateColumns: `repeat(${dailySpikes.length || 30}, minmax(0, 1fr))` }}
          >
            {dailySpikes.map((d, idx) => {
              const pct = (d.expense / maxDayVal) * 100;
              const isPeak = peakDay.day === d.day && d.expense > 0;
              return (
                <div
                  key={d.date}
                  onMouseEnter={() => setHoveredDay(idx)}
                  onMouseLeave={() => setHoveredDay(null)}
                  className="group flex h-full items-end justify-center"
                >
                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full max-w-[14px] rounded-t-sm transition-all ${
                      isPeak ? 'bg-rose-600' : 'bg-indigo-400/80 group-hover:bg-indigo-600'
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* X-Axis Day Labels */}
        <div
          className="mt-1.5 grid gap-1 text-center"
          style={{ gridTemplateColumns: `repeat(${dailySpikes.length || 30}, minmax(0, 1fr))` }}
        >
          {dailySpikes.map((d) => (
            <span
              key={d.date}
              className={`text-[10px] ${
                hoveredDay !== null && dailySpikes[hoveredDay]?.day === d.day
                  ? 'font-bold text-indigo-700'
                  : 'text-slate-400'
              }`}
            >
              {d.day}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
