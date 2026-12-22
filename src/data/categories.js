export const EXPENSE_CATEGORIES = [
  { id: 'Housing', label: 'Housing', color: '#4f46e5', softBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400', icon: 'Home' },
  { id: 'Food & Dining', label: 'Food & Dining', color: '#7c3aed', softBg: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400', icon: 'Utensils' },
  { id: 'Groceries', label: 'Groceries', color: '#0ea5e9', softBg: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400', icon: 'ShoppingBasket' },
  { id: 'Transportation', label: 'Transportation', color: '#f59e0b', softBg: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400', icon: 'Car' },
  { id: 'Shopping', label: 'Shopping', color: '#ec4899', softBg: 'bg-pink-50 text-pink-600 dark:bg-pink-500/15 dark:text-pink-400', icon: 'ShoppingBag' },
  { id: 'Bills & Utilities', label: 'Bills & Utilities', color: '#6366f1', softBg: 'bg-indigo-50 text-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-300', icon: 'Zap' },
  { id: 'Health', label: 'Health', color: '#10b981', softBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400', icon: 'HeartPulse' },
  { id: 'Entertainment', label: 'Entertainment', color: '#8b5cf6', softBg: 'bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400', icon: 'Film' },
  { id: 'Education', label: 'Education', color: '#14b8a6', softBg: 'bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400', icon: 'GraduationCap' },
  { id: 'Travel', label: 'Travel', color: '#f97316', softBg: 'bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400', icon: 'Plane' },
  { id: 'Other Expense', label: 'Other Expense', color: '#64748b', softBg: 'bg-slate-100 text-slate-600 dark:bg-slate-700/40 dark:text-slate-300', icon: 'Receipt' },
];

export const INCOME_CATEGORIES = [
  { id: 'Salary', label: 'Salary', color: '#10b981', softBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400', icon: 'Briefcase' },
  { id: 'Freelance', label: 'Freelance', color: '#059669', softBg: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300', icon: 'Laptop' },
  { id: 'Investments', label: 'Investments', color: '#0ea5e9', softBg: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400', icon: 'TrendingUp' },
  { id: 'Dividends', label: 'Dividends', color: '#14b8a6', softBg: 'bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400', icon: 'Coins' },
  { id: 'Refund', label: 'Refund', color: '#6366f1', softBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400', icon: 'RotateCcw' },
  { id: 'Gift', label: 'Gift', color: '#8b5cf6', softBg: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400', icon: 'Gift' },
  { id: 'Other Income', label: 'Other Income', color: '#64748b', softBg: 'bg-slate-100 text-slate-600 dark:bg-slate-700/40 dark:text-slate-300', icon: 'Wallet' },
];

export const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

export const CATEGORY_MAP = ALL_CATEGORIES.reduce((acc, cat) => {
  acc[cat.id] = cat;
  return acc;
}, {});

export function getCategoryMeta(categoryId) {
  return (
    CATEGORY_MAP[categoryId] || {
      id: categoryId || 'Other',
      label: categoryId || 'Other',
      color: '#64748b',
      softBg: 'bg-slate-100 text-slate-600 dark:bg-slate-700/40 dark:text-slate-300',
      icon: 'Tag',
    }
  );
}

export const PAYMENT_METHODS = [
  'UPI',
  'Credit Card',
  'Debit Card',
  'Bank Transfer',
  'Net Banking',
  'Cash',
  'Digital Wallet',
];

export const GOAL_CATEGORIES = [
  { id: 'Emergency Fund', icon: 'ShieldCheck', color: '#10b981' },
  { id: 'Technology', icon: 'Laptop', color: '#4f46e5' },
  { id: 'Travel', icon: 'Plane', color: '#7c3aed' },
  { id: 'Home', icon: 'Home', color: '#0ea5e9' },
  { id: 'Vehicle', icon: 'Car', color: '#f59e0b' },
  { id: 'Education', icon: 'GraduationCap', color: '#14b8a6' },
  { id: 'Investment', icon: 'TrendingUp', color: '#ec4899' },
  { id: 'Other', icon: 'Target', color: '#64748b' },
];

export const GOAL_COLORS = [
  { id: 'indigo', hex: '#4f46e5', label: 'Indigo' },
  { id: 'violet', hex: '#7c3aed', label: 'Violet' },
  { id: 'emerald', hex: '#10b981', label: 'Emerald' },
  { id: 'sky', hex: '#0ea5e9', label: 'Sky' },
  { id: 'amber', hex: '#f59e0b', label: 'Amber' },
  { id: 'pink', hex: '#ec4899', label: 'Pink' },
];

export const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', locale: 'en-IN', decimals: 0 },
  { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US', decimals: 2 },
  { code: 'EUR', symbol: '€', name: 'Euro', locale: 'en-IE', decimals: 2 },
  { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB', decimals: 2 },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', locale: 'ja-JP', decimals: 0 },
];

export function getCurrencyMeta(code) {
  return CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
}
