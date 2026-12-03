import { useEffect, useState, FormEvent } from 'react';
import { Plus, Pencil, Trash2, Wallet, Briefcase, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import type { Income } from '../types';

export default function IncomePage() {
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [monthFilter, setMonthFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [source, setSource] = useState('Monthly Salary');
  const [type, setType] = useState<'salary' | 'other'>('salary');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.getIncomes(monthFilter || undefined);
      setIncomes(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [monthFilter]);

  const resetForm = () => {
    setEditingId(null);
    setSource('Monthly Salary');
    setType('salary');
    setAmount('');
    setDate(new Date().toISOString().slice(0, 10));
    setNotes('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!source.trim() || Number.isNaN(num) || num <= 0 || !date) return;

    if (editingId !== null) {
      await api.updateIncome(editingId, {
        source: source.trim(),
        type,
        amount: num,
        date,
        notes: notes.trim(),
      });
    } else {
      await api.createIncome({
        source: source.trim(),
        type,
        amount: num,
        date,
        notes: notes.trim(),
      });
    }
    resetForm();
    window.dispatchEvent(new CustomEvent('dhan:summary-refresh'));
    load();
  };

  const startEdit = (inc: Income) => {
    setEditingId(inc.id);
    setSource(inc.source);
    setType(inc.type);
    setAmount(String(inc.amount));
    setDate(inc.date);
    setNotes(inc.notes || '');
  };

  const handleDelete = async (id: number) => {
    await api.deleteIncome(id);
    if (editingId === id) resetForm();
    window.dispatchEvent(new CustomEvent('dhan:summary-refresh'));
    load();
  };

  const salaryTotal = incomes.filter((i) => i.type === 'salary').reduce((s, i) => s + i.amount, 0);
  const otherTotal = incomes.filter((i) => i.type !== 'salary').reduce((s, i) => s + i.amount, 0);
  const grandTotal = salaryTotal + otherTotal;
  const formatINR = (v: number) => `₹${v.toLocaleString('en-IN')}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Income Tracker</h2>
          <p className="text-sm text-slate-500">Income = Salary + Anything Else (bonus, family, freelance, etc.)</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-indigo-500"
          />
          {monthFilter && (
            <button
              type="button"
              onClick={() => setMonthFilter('')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Show All
            </button>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">Total Income</span>
            <Wallet className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{formatINR(grandTotal)}</p>
          <p className="mt-1 text-xs text-slate-500">Salary + Anything Else</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">Salary</span>
            <Briefcase className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{formatINR(salaryTotal)}</p>
          <p className="mt-1 text-xs text-slate-500">Primary salary income</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500">Anything Else</span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{formatINR(otherTotal)}</p>
          <p className="mt-1 text-xs text-slate-500">Bonus, family, friend, extra</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              {editingId !== null ? 'Edit Income' : 'Add Income'}
            </h3>
            {editingId !== null && (
              <button type="button" onClick={resetForm} className="text-xs text-slate-500 hover:text-slate-800">
                Cancel
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Type *</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setType('salary');
                    if (!source || source === 'Bonus') setSource('Monthly Salary');
                  }}
                  className={`rounded-xl border py-2 text-sm font-medium transition ${
                    type === 'salary'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Salary
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setType('other');
                    if (source === 'Monthly Salary') setSource('');
                  }}
                  className={`rounded-xl border py-2 text-sm font-medium transition ${
                    type === 'other'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Anything Else
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Source *</label>
              <input
                type="text"
                required
                placeholder={type === 'salary' ? 'Monthly Salary' : 'e.g. Diwali Bonus, Friend, Papa'}
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Amount (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="58000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Date *</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Notes (optional)</label>
              <input
                type="text"
                placeholder="Optional note"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              <span>{editingId !== null ? 'Update Income' : 'Add Income'}</span>
            </button>
          </form>
        </div>

        {/* Income List */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-8">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      Loading income...
                    </td>
                  </tr>
                ) : incomes.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      No income entries found.
                    </td>
                  </tr>
                ) : (
                  incomes.map((inc) => (
                    <tr key={inc.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{inc.date}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{inc.source}</p>
                        {inc.notes && <p className="text-xs text-slate-400">{inc.notes}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                            inc.type === 'salary'
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {inc.type === 'salary' ? 'Salary' : 'Other'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-emerald-700">
                        {formatINR(inc.amount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => startEdit(inc)}
                          className="mr-1 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(inc.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
