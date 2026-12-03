import type { CategoryItem, ChartData, CommonItem, Expense, Income, SummaryData } from '../types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

export const api = {
  getSummary: (date: string, month: string) =>
    request<SummaryData>(`/api/summary?date=${encodeURIComponent(date)}&month=${encodeURIComponent(month)}`),
  getChartData: (year: string, month: string) =>
    request<ChartData>(`/api/summary/charts?year=${encodeURIComponent(year)}&month=${encodeURIComponent(month)}`),

  getCommonItems: () => request<CommonItem[]>('/api/common-items'),
  createCommonItem: (data: Omit<CommonItem, 'id' | 'sort_order'>) =>
    request<CommonItem>('/api/common-items', { method: 'POST', body: JSON.stringify(data) }),
  updateCommonItem: (id: number, data: Partial<CommonItem>) =>
    request<CommonItem>(`/api/common-items/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCommonItem: (id: number) =>
    request<{ deleted: boolean }>(`/api/common-items/${id}`, { method: 'DELETE' }),
  reorderCommonItems: (ids: number[]) =>
    request<{ ok: boolean }>('/api/common-items/reorder', { method: 'PUT', body: JSON.stringify({ ids }) }),

  getExpenses: (params: { date?: string; month?: string; category?: string; search?: string; limit?: number }) => {
    const sp = new URLSearchParams();
    if (params.date) sp.set('date', params.date);
    if (params.month) sp.set('month', params.month);
    if (params.category && params.category !== 'All') sp.set('category', params.category);
    if (params.search) sp.set('search', params.search);
    if (params.limit) sp.set('limit', String(params.limit));
    return request<Expense[]>(`/api/expenses?${sp.toString()}`);
  },
  createExpense: (data: Omit<Expense, 'id' | 'created_at'>) =>
    request<Expense>('/api/expenses', { method: 'POST', body: JSON.stringify(data) }),
  updateExpense: (id: number, data: Partial<Expense>) =>
    request<Expense>(`/api/expenses/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteExpense: (id: number) =>
    request<{ deleted: boolean }>(`/api/expenses/${id}`, { method: 'DELETE' }),

  getIncomes: (month?: string) => {
    const q = month ? `?month=${encodeURIComponent(month)}` : '';
    return request<Income[]>(`/api/incomes${q}`);
  },
  createIncome: (data: Omit<Income, 'id' | 'created_at'>) =>
    request<Income>('/api/incomes', { method: 'POST', body: JSON.stringify(data) }),
  updateIncome: (id: number, data: Partial<Income>) =>
    request<Income>(`/api/incomes/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteIncome: (id: number) =>
    request<{ deleted: boolean }>(`/api/incomes/${id}`, { method: 'DELETE' }),

  getCategories: () => request<CategoryItem[]>('/api/categories'),
  createCategory: (name: string) =>
    request<CategoryItem>('/api/categories', { method: 'POST', body: JSON.stringify({ name }) }),
  updateCategory: (id: number, name: string) =>
    request<CategoryItem>(`/api/categories/${id}`, { method: 'PUT', body: JSON.stringify({ name }) }),
  deleteCategory: (id: number) =>
    request<{ deleted: boolean }>(`/api/categories/${id}`, { method: 'DELETE' }),
};
