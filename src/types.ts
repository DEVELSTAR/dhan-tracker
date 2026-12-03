export type Category = 'Food' | 'Domestic' | 'Special' | 'Saniya' | 'Family' | 'Bills' | 'Other';

export interface CategoryItem {
  id: number;
  name: string;
  sort_order: number;
}

export interface CommonItem {
  id: number;
  name: string;
  default_price: number;
  quantity: string;
  category: string;
  emoji: string;
  sort_order: number;
}

export interface Expense {
  id: number;
  item: string;
  price: number;
  date: string;
  quantity: string;
  category: string;
  notes: string;
  created_at?: string;
}

export interface Income {
  id: number;
  source: string;
  type: 'salary' | 'other';
  amount: number;
  date: string;
  notes: string;
  created_at?: string;
}

export interface CategoryBreakdown {
  category: string;
  total: number;
  count: number;
}

export interface SummaryData {
  today: string;
  month: string;
  todayExpense: number;
  todayCount: number;
  monthExpense: number;
  monthCount: number;
  salaryIncome: number;
  otherIncome: number;
  totalIncome: number;
  netBalance: number;
  categoryBreakdown: CategoryBreakdown[];
  availableMonths: string[];
}

export interface MonthlySpike {
  month: string;
  label: string;
  expense: number;
  income: number;
}

export interface DailySpike {
  day: number;
  date: string;
  expense: number;
  count: number;
}

export interface ChartData {
  year: string;
  month: string;
  years: string[];
  monthlySpikes: MonthlySpike[];
  dailySpikes: DailySpike[];
}
