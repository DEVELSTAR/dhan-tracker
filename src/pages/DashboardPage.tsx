import { useEffect, useState, FormEvent } from 'react';
import {
  Plus,
  Check,
  Trash2,
  Save,
  Pencil,
  GripVertical,
  Tags,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import type { CategoryItem, CommonItem, Expense } from '../types';

const CATEGORIES = ['Food', 'Domestic', 'Special', 'Saniya', 'Family', 'Bills', 'Other'];

const getLocalToday = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
};

const getLocalYesterday = () => {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
};

interface RowDraft {
  name: string;
  price: string;
  quantity: string;
  category: string;
  emoji: string;
}

export default function DashboardPage() {
  const selectedDate = getLocalToday();
  const yesterdayDate = getLocalYesterday();
  const [commonItems, setCommonItems] = useState<CommonItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [drafts, setDrafts] = useState<Record<number, RowDraft>>({});
  const [todayExpenses, setTodayExpenses] = useState<Expense[]>([]);
  const [yesterdayExpenses, setYesterdayExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Unified top form (Quick Custom Expense / Add Common Preset)
  const [formEmoji, setFormEmoji] = useState('🛒');
  const [customItem, setCustomItem] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [customQty, setCustomQty] = useState('');
  const [customCat, setCustomCat] = useState('Food');
  const [editingExpenseId, setEditingExpenseId] = useState<number | null>(null);

  // Drag-and-drop state for common items
  const [draggedItemId, setDraggedItemId] = useState<number | null>(null);
  const [dragOverItemId, setDragOverItemId] = useState<number | null>(null);

  // Category CRUD modal state
  const [showCatModal, setShowCatModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [catDrafts, setCatDrafts] = useState<Record<number, string>>({});

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const loadData = async (targetDate: string) => {
    try {
      const [itemsData, expData, yestData, catData] = await Promise.all([
        api.getCommonItems(),
        api.getExpenses({ date: targetDate }),
        api.getExpenses({ date: yesterdayDate }),
        api.getCategories(),
      ]);
      setCommonItems(itemsData);
      setTodayExpenses(expData);
      setYesterdayExpenses(yestData);
      setCategories(catData);
      const nextCatDrafts: Record<number, string> = {};
      for (const c of catData) nextCatDrafts[c.id] = c.name;
      setCatDrafts(nextCatDrafts);
      window.dispatchEvent(new CustomEvent('dhan:summary-refresh', { detail: { date: targetDate } }));

      const nextDrafts: Record<number, RowDraft> = {};
      for (const ci of itemsData) {
        nextDrafts[ci.id] = {
          name: ci.name,
          price: String(ci.default_price),
          quantity: ci.quantity || '',
          category: ci.category || 'Food',
          emoji: ci.emoji || '🛒',
        };
      }
      setDrafts(nextDrafts);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedDate);
  }, [selectedDate]);

  const updateDraft = (id: number, field: keyof RowDraft, value: string) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: value,
      },
    }));
  };

  // 1-Click Add common item (using current inline price & qty) to selectedDate
  const handleAddCommonToDate = async (ci: CommonItem) => {
    const draft = drafts[ci.id];
    const name = (draft?.name ?? ci.name).trim();
    const price = Number(draft?.price ?? ci.default_price);
    const quantity = (draft?.quantity ?? ci.quantity ?? '').trim();
    const category = draft?.category ?? ci.category ?? 'Food';

    if (!name || Number.isNaN(price) || price <= 0) return;

    await api.createExpense({
      item: name,
      price,
      date: selectedDate,
      quantity,
      category,
      notes: '',
    });
    showToast(`Added ${ci.emoji} ${name} (₹${price}) to ${selectedDate}`);
    loadData(selectedDate);
  };

  // Save updated default values for a common item
  const handleUpdateCommonItem = async (id: number) => {
    const draft = drafts[id];
    if (!draft || !draft.name.trim() || Number.isNaN(Number(draft.price))) return;
    await api.updateCommonItem(id, {
      name: draft.name.trim(),
      default_price: Number(draft.price),
      quantity: draft.quantity.trim(),
      category: draft.category,
      emoji: draft.emoji || '🛒',
    });
    showToast(`Updated preset: ${draft.name.trim()}`);
    loadData(selectedDate);
  };

  // Delete a common item
  const handleDeleteCommonItem = async (id: number, name: string) => {
    await api.deleteCommonItem(id);
    showToast(`Removed ${name} from common items`);
    loadData(selectedDate);
  };

  // Drag-and-drop reorder common items
  const handleDropOnItem = async (targetId: number) => {
    if (draggedItemId === null || draggedItemId === targetId) {
      setDraggedItemId(null);
      setDragOverItemId(null);
      return;
    }

    const fromIndex = commonItems.findIndex((i) => i.id === draggedItemId);
    const toIndex = commonItems.findIndex((i) => i.id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const reordered = [...commonItems];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);

    setCommonItems(reordered);
    setDraggedItemId(null);
    setDragOverItemId(null);

    try {
      await api.reorderCommonItems(reordered.map((i) => i.id));
    } catch (err) {
      console.error(err);
      loadData(selectedDate);
    }
  };

  // Add a brand new common item from unified form
  const handleAddAsPreset = async () => {
    const priceNum = Number(customPrice);
    if (!customItem.trim() || Number.isNaN(priceNum) || priceNum < 0) return;

    await api.createCommonItem({
      name: customItem.trim(),
      default_price: priceNum,
      quantity: customQty.trim(),
      category: customCat,
      emoji: formEmoji.trim() || '🛒',
    });
    showToast(`Added ${customItem.trim()} to common items`);
    setFormEmoji('🛒');
    setCustomItem('');
    setCustomPrice('');
    setCustomQty('');
    setCustomCat('Food');
    loadData(selectedDate);
  };

  // Custom / one-off expense add or edit
  const handleCustomSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const priceNum = Number(customPrice);
    if (!customItem.trim() || Number.isNaN(priceNum) || priceNum <= 0) return;

    if (editingExpenseId !== null) {
      await api.updateExpense(editingExpenseId, {
        item: customItem.trim(),
        price: priceNum,
        date: selectedDate,
        quantity: customQty.trim(),
        category: customCat,
      });
      showToast(`Updated ${customItem.trim()}`);
    } else {
      await api.createExpense({
        item: customItem.trim(),
        price: priceNum,
        date: selectedDate,
        quantity: customQty.trim(),
        category: customCat,
        notes: '',
      });
      showToast(`Added ${customItem.trim()} (₹${priceNum})`);
    }
    setEditingExpenseId(null);
    setCustomItem('');
    setCustomPrice('');
    setCustomQty('');
    setCustomCat('Food');
    loadData(selectedDate);
  };

  const startEditExpense = (exp: Expense) => {
    setEditingExpenseId(exp.id);
    setCustomItem(exp.item);
    setCustomPrice(String(exp.price));
    setCustomQty(exp.quantity || '');
    setCustomCat(exp.category || 'Food');
  };

  const handleDeleteExpense = async (id: number) => {
    await api.deleteExpense(id);
    if (editingExpenseId === id) {
      setEditingExpenseId(null);
      setCustomItem('');
      setCustomPrice('');
      setCustomQty('');
    }
    showToast('Expense deleted');
    loadData(selectedDate);
  };

  // Category CRUD handlers
  const handleCreateCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await api.createCategory(newCatName.trim());
      setNewCatName('');
      showToast(`Added category: ${newCatName.trim()}`);
      loadData(selectedDate);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to add category');
    }
  };

  const handleUpdateCategory = async (id: number) => {
    const name = (catDrafts[id] || '').trim();
    if (!name) return;
    try {
      await api.updateCategory(id, name);
      showToast(`Updated category: ${name}`);
      loadData(selectedDate);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update category');
    }
  };

  const handleDeleteCategory = async (id: number, name: string) => {
    try {
      await api.deleteCategory(id);
      showToast(`Deleted category: ${name}`);
      loadData(selectedDate);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete category');
    }
  };

  const categoryNames = categories.length > 0 ? categories.map((c) => c.name) : CATEGORIES;

  const formatINR = (val: number) => `₹${val.toLocaleString('en-IN')}`;

  return (
    <>
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg">
          <Check className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
      <div className="space-y-6">

        <div className="space-y-4">
          {/* Common Items Small Cards */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            {/* Small Cards Grid of All Common Items */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
              {commonItems.map((ci) => {
                const draft = drafts[ci.id] || {
                  name: ci.name,
                  price: String(ci.default_price),
                  quantity: ci.quantity || '',
                  category: ci.category || 'Food',
                  emoji: ci.emoji || '🛒',
                };
                return (
                  <div
                    key={ci.id}
                    draggable
                    onDragStart={() => setDraggedItemId(ci.id)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverItemId !== ci.id) setDragOverItemId(ci.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverItemId === ci.id) setDragOverItemId(null);
                    }}
                    onDrop={() => handleDropOnItem(ci.id)}
                    onDragEnd={() => {
                      setDraggedItemId(null);
                      setDragOverItemId(null);
                    }}
                    className={`group flex flex-col justify-between rounded-xl border bg-white p-2.5 shadow-sm transition ${draggedItemId === ci.id
                      ? 'opacity-50 border-indigo-400'
                      : dragOverItemId === ci.id
                        ? 'border-indigo-500 ring-2 ring-indigo-300 bg-indigo-50/30'
                        : 'border-slate-200 hover:border-indigo-300 hover:shadow'
                      }`}
                  >
                    {/* Card Header: Drag handle + Clickable Emoji/Name + Save/Delete */}
                    <div className="flex items-start justify-between gap-1">
                      <div className="flex min-w-0 flex-1 items-center gap-0.5">
                        <span
                          title="Drag to reorder"
                          className="cursor-grab text-slate-300 hover:text-slate-500 active:cursor-grabbing"
                        >
                          <GripVertical className="h-3.5 w-3.5" />
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAddCommonToDate(ci)}
                          title={`Click to add ${draft.name} (₹${draft.price}) to ${selectedDate}`}
                          className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg px-1 py-0.5 text-left transition hover:bg-indigo-50 active:scale-95"
                        >
                          <span className="text-lg leading-none">{ci.emoji || '🛒'}</span>
                          <span className="truncate text-sm font-semibold text-slate-800 group-hover:text-indigo-700">
                            {draft.name}
                          </span>
                        </button>
                      </div>
                      <div className="flex shrink-0 items-center opacity-70 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => handleUpdateCommonItem(ci.id)}
                          title="Save updated default price/qty"
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                        >
                          <Save className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCommonItem(ci.id, ci.name)}
                          title="Delete common item"
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    {/* Inline Price + Optional Qty + Quick Add Button */}
                    <div className="mt-2 flex items-center gap-1.5">
                      <div className="relative w-16 shrink-0">
                        <span className="pointer-events-none absolute left-1.5 top-1 text-[11px] text-slate-400">
                          ₹
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={draft.price}
                          onChange={(e) => updateDraft(ci.id, 'price', e.target.value)}
                          className="w-full rounded-lg border border-slate-200 py-1 pl-4 pr-1 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500"
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="qty"
                        value={draft.quantity}
                        onChange={(e) => updateDraft(ci.id, 'quantity', e.target.value)}
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 px-1.5 py-1 text-[11px] text-slate-600 outline-none focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddCommonToDate(ci)}
                        title={`Add to ${selectedDate}`}
                        className="shrink-0 rounded-lg bg-emerald-500 px-2 py-1 text-xs font-bold text-white transition hover:bg-emerald-600 active:scale-95"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Below: Add Form (left) | Today's Expenses (middle) | Yesterday's Expenses (right) */}
          <div className="flex flex-wrap items-start gap-4">
            {/* Left: Add Expense or Common Preset Form */}
            <form
              onSubmit={handleCustomSubmit}
              className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {editingExpenseId !== null ? 'Edit Expense' : 'Add Expense or Common Preset'}
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCatModal(true)}
                    title="Manage Categories"
                    className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-indigo-600"
                  >
                    <Tags className="h-3 w-3" />
                    <span>Categories</span>
                  </button>
                  {editingExpenseId !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingExpenseId(null);
                        setCustomItem('');
                        setCustomPrice('');
                        setCustomQty('');
                      }}
                      className="text-xs text-slate-500 hover:text-slate-800"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={formEmoji}
                    onChange={(e) => setFormEmoji(e.target.value)}
                    title="Emoji (for preset)"
                    className="w-11 shrink-0 rounded-lg border border-slate-200 px-1.5 py-1.5 text-center text-sm outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Item name *"
                    value={customItem}
                    onChange={(e) => setCustomItem(e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="Price ₹ *"
                    value={customPrice}
                    onChange={(e) => setCustomPrice(e.target.value)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Qty (kg/gm)"
                    value={customQty}
                    onChange={(e) => setCustomQty(e.target.value)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm outline-none focus:border-indigo-500"
                  />
                  <select
                    value={customCat}
                    onChange={(e) => setCustomCat(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm outline-none focus:border-indigo-500"
                  >
                    {categoryNames.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{editingExpenseId !== null ? 'Save' : 'Add Expense'}</span>
                  </button>
                  {editingExpenseId === null && (
                    <button
                      type="button"
                      onClick={handleAddAsPreset}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Preset</span>
                    </button>
                  )}
                </div>
              </div>
            </form>

            {/* Middle: Today's Expenses */}
            <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Today&apos;s Expenses</h3>
                <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                  {formatINR(todayExpenses.reduce((sum, e) => sum + e.price, 0))}
                </span>
              </div>

              {loading ? (
                <p className="py-3 text-center text-xs text-slate-400">Loading...</p>
              ) : todayExpenses.length === 0 ? (
                <p className="py-3 text-center text-xs text-slate-400">
                  No expenses for today yet. Click any item above to add it!
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {todayExpenses.map((exp) => (
                    <li key={exp.id} className="flex items-center justify-between py-2 text-sm">
                      <div className="flex min-w-0 items-center gap-2 pr-2">
                        <span className="truncate font-medium text-slate-800">{exp.item}</span>
                        {exp.quantity && (
                          <span className="shrink-0 text-xs text-slate-400">({exp.quantity})</span>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-semibold text-slate-900">{formatINR(exp.price)}</span>
                        <button
                          type="button"
                          onClick={() => startEditExpense(exp)}
                          title="Edit expense"
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(exp.id)}
                          title="Delete expense"
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Right: Yesterday's Expenses */}
            <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Yesterday&apos;s Expenses</h3>
                <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                  {formatINR(yesterdayExpenses.reduce((sum, e) => sum + e.price, 0))}
                </span>
              </div>

              {loading ? (
                <p className="py-3 text-center text-xs text-slate-400">Loading...</p>
              ) : yesterdayExpenses.length === 0 ? (
                <p className="py-3 text-center text-xs text-slate-400">
                  No expenses recorded for yesterday ({yesterdayDate}).
                </p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {yesterdayExpenses.map((exp) => (
                    <li key={exp.id} className="flex items-center justify-between py-2 text-sm">
                      <div className="flex min-w-0 items-center gap-2 pr-2">
                        <span className="truncate font-medium text-slate-800">{exp.item}</span>
                        {exp.quantity && (
                          <span className="shrink-0 text-xs text-slate-400">({exp.quantity})</span>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-semibold text-slate-900">{formatINR(exp.price)}</span>
                        <button
                          type="button"
                          onClick={() => startEditExpense(exp)}
                          title="Edit expense"
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(exp.id)}
                          title="Delete expense"
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Category CRUD Modal */}
      {showCatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Manage Categories</h3>
              <button
                type="button"
                onClick={() => setShowCatModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="mb-4 flex gap-2">
              <input
                type="text"
                required
                placeholder="New category name..."
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                className="flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                <span>Add</span>
              </button>
            </form>

            <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
              {categories.map((c) => (
                <li key={c.id} className="flex items-center gap-2 py-2">
                  <input
                    type="text"
                    value={catDrafts[c.id] ?? c.name}
                    onChange={(e) =>
                      setCatDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                    }
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleUpdateCategory(c.id)}
                    title="Save category name"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600"
                  >
                    <Save className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(c.id, c.name)}
                    title="Delete category"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
