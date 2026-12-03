import { ReactNode, useEffect, useState, useCallback } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { LayoutDashboard, History, Wallet, IndianRupee, BarChart3 } from 'lucide-react';
import { api } from '../lib/api';
import type { SummaryData } from '../types';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/history', label: 'All Expenses', icon: History },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/income', label: 'Income', icon: Wallet },
];

const getLocalToday = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
};

export default function Layout({ children }: { children: ReactNode }) {
  const [summary, setSummary] = useState<SummaryData | null>(null);

  const loadSummary = useCallback(async () => {
    try {
      const today = getLocalToday();
      const data = await api.getSummary(today, today.slice(0, 7));
      setSummary(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    const handler = () => {
      loadSummary();
    };
    window.addEventListener('dhan:summary-refresh', handler);
    return () => window.removeEventListener('dhan:summary-refresh', handler);
  }, [loadSummary]);

  const formatINR = (val: number) => `₹${val.toLocaleString('en-IN')}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <Link to="/" className="flex items-center gap-2 transition hover:opacity-80">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
              <IndianRupee className="h-4 w-4" />
            </div>
            <h1 className="text-base font-bold tracking-tight text-slate-900">Dhan Tracker</h1>
          </Link>

          {/* Compact Navbar Summary Pills */}
          {summary && (
            <div className="order-3 flex w-full flex-wrap items-center justify-center gap-1.5 border-t border-slate-100 pt-2 lg:order-2 lg:w-auto lg:border-t-0 lg:pt-0">
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs">
                <span className="text-slate-500">Today:</span>
                <span className="font-bold text-slate-900">{formatINR(summary.todayExpense)}</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs">
                <span className="text-slate-500">Month:</span>
                <span className="font-bold text-rose-600">{formatINR(summary.monthExpense)}</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 text-xs">
                <span className="text-emerald-700">Income:</span>
                <span className="font-bold text-emerald-700">{formatINR(summary.totalIncome)}</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs">
                <span className="text-slate-500">Balance:</span>
                <span
                  className={`font-bold ${
                    summary.netBalance < 0 ? 'text-rose-600' : 'text-slate-900'
                  }`}
                >
                  {formatINR(summary.netBalance)}
                </span>
              </div>
            </div>
          )}

          <nav className="order-2 flex items-center gap-1 lg:order-3">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="w-full px-4 py-4 sm:px-6">{children}</main>
    </div>
  );
}
