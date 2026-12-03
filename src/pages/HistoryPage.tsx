import { useEffect, useState, FormEvent } from 'react';
import { Search, Pencil, Trash2, X } from 'lucide-react';
import { api } from '../lib/api';
import type { CategoryItem, Expense, SummaryData } from '../types';

const DEFAULT_CATEGORIES = ['Food', 'Domestic', 'Special', 'Saniya', 'Family', 'Bills', 'Other'];

export default function HistoryPage() {
  const [month, setMonth] = useState<string>(new Date().toISOString().slice(0, 7));
  const [category, setCategory] = useState<string>('All');
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [search, setSearch] = useState<string>('');
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState<Expense | null>(null);
  const [editItem, setEditItem] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editQty, setEditQty] = useState('');
  const [editCat, setEditCat] = useState('Food');

  const load = async () => {
    setLoading(true);
    try {
      const [expData, sumData, catData] = await Promise.all([
        api.getExpenses({ month, category, search: search.trim() || undefined }),
        api.getSummary(new Date().toISOString().slice(0, 10), month),
        api.getCategories(),
      ]);
      setExpenses(expData);
      setSummary(sumData);
      setCategories(catData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [month, category]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    load();
  };

  const openEdit = (exp: Expense) => {
    setEditing(exp);
    setEditItem(exp.item);
    setEditPrice(String(exp.price));
    setEditDate(exp.date);
    setEditQty(exp.quantity || '');
    setEditCat(exp.category || 'Food');
  };

  const saveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await api.updateExpense(editing.id, {
      item: editItem.trim(),
      price: Number(editPrice),
      date: editDate,
      quantity: editQty.trim(),
      category: editCat,
    });
    setEditing(null);
    window.dispatchEvent(new CustomEvent('dhan:summary-refresh'));
    load();
  };

  const handleDelete = async (id: number) => {
    await api.deleteExpense(id);
    window.dispatchEvent(new CustomEvent('dhan:summary-refresh'));
    load();
  };

  const catNames = categories.length > 0 ? categories.map((c) => c.name) : DEFAULT_CATEGORIES;
  const totalFiltered = expenses.reduce((sum, e) => sum + e.price, 0);
  const formatINR = (v: number) => `₹${v.toLocaleString('en-IN')}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">All Expenses</h2>
          <p className="text-sm text-slate-500">
            Browse, filter, edit, or delete your 2026 &amp; recent expense records.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm">
          Filtered Total: <span className="text-indigo-600">{formatINR(totalFiltered)}</span> ({expenses.length} items)
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">Month</label>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
          >
            {['All', ...catNames].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={handleSearch} className="flex flex-1 items-end gap-2">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-500">Search Item</label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search milk, dahi, rent..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Search
          </button>
        </form>
      </div>

      {/* Category breakdown pills */}
      {summary && summary.categoryBreakdown.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {summary.categoryBreakdown.map((cb) => (
            <button
              key={cb.category}
              type="button"
              onClick={() => setCategory(cb.category === category ? 'All' : cb.category)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                category === cb.category
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cb.category}: <span className="font-bold">{formatINR(cb.total)}</span> ({cb.count})
            </button>
          ))}
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Qty / Unit</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    Loading expenses...
                  </td>
                </tr>
              ) : expenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    No expenses found for this filter.
                  </td>
                </tr>
              ) : (
                expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">{exp.date}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{exp.item}</td>
                    <td className="px-4 py-3 text-slate-500">{exp.quantity || '—'}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                        {exp.category}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-900">
                      {formatINR(exp.price)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(exp)}
                        className="mr-1 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(exp.id)}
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

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Edit Expense</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={saveEdit} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Item *</label>
                <input
                  type="text"
                  required
                  value={editItem}
                  onChange={(e) => setEditItem(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Price (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Date *</label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Qty / Unit</label>
                  <input
                    type="text"
                    value={editQty}
                    onChange={(e) => setEditQty(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Category</label>
                  <select
                    value={editCat}
                    onChange={(e) => setEditCat(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  >
                    {catNames.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
