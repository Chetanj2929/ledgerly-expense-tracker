import { getCategoryMeta } from '../data/categories';
import {
  formatDate,
  formatMonthLabel,
  getDaysInMonth,
  getMonthKey,
  shiftMonthKey,
} from './formatters';
import {
  getDuplicateIdSet,
  roundMoney,
  subtractMoney,
  sumMoney,
} from './validation';

export function sumByType(transactions, type) {
  return sumMoney(
    transactions.filter((t) => t.type === type),
    (t) => t.amount
  );
}

export function getMonthTransactions(transactions, monthKey) {
  return transactions.filter((t) => t.date && t.date.startsWith(monthKey));
}

export function getMonthSummary(transactions, monthKey) {
  const list = getMonthTransactions(transactions, monthKey);
  const income = sumByType(list, 'income');
  const expenses = sumByType(list, 'expense');
  const savings = subtractMoney(income, expenses);
  const savingsRate = income > 0 ? (savings / income) * 100 : 0;
  return { income, expenses, savings, savingsRate, count: list.length, transactions: list };
}

/**
 * Returns structured percentage change that handles zero/missing baseline safely.
 */
export function calcChange(current, previous) {
  const cur = roundMoney(current);
  const prev = roundMoney(previous);
  if (prev === 0 && cur === 0) {
    return { percent: 0, delta: 0, status: 'flat', hasBaseline: true };
  }
  if (prev === 0) {
    return { percent: null, delta: cur, status: 'new', hasBaseline: false };
  }
  const delta = subtractMoney(cur, prev);
  const percent = (delta / Math.abs(prev)) * 100;
  return {
    percent: Number.isFinite(percent) ? percent : 0,
    delta,
    status: Math.abs(percent) < 0.05 ? 'flat' : percent > 0 ? 'up' : 'down',
    hasBaseline: true,
  };
}

export function calcPercentChange(current, previous) {
  const res = calcChange(current, previous);
  return res.hasBaseline ? res.percent : null;
}

export function getMonthOverMonthComparison(transactions, monthKey = getMonthKey(new Date())) {
  const prevMonthKey = shiftMonthKey(monthKey, -1);
  const current = getMonthSummary(transactions, monthKey);
  const previous = getMonthSummary(transactions, prevMonthKey);

  return {
    monthKey,
    prevMonthKey,
    monthLabel: formatMonthLabel(monthKey, 'long'),
    prevMonthLabel: formatMonthLabel(prevMonthKey, 'long'),
    hasPreviousData: previous.count > 0,
    current,
    previous,
    incomeChange: calcChange(current.income, previous.income),
    expenseChange: calcChange(current.expenses, previous.expenses),
    savingsChange: calcChange(current.savings, previous.savings),
    savingsRateDelta: Number((current.savingsRate - previous.savingsRate).toFixed(1)),
  };
}

export function getCategoryBreakdown(transactions, type = 'expense') {
  const filtered = transactions.filter((t) => t.type === type);
  const total = sumMoney(filtered, (t) => t.amount);
  const map = new Map();

  filtered.forEach((t) => {
    const key = t.category || (type === 'expense' ? 'Other Expense' : 'Other Income');
    const prev = map.get(key) || { name: key, items: [] };
    prev.items.push(t);
    map.set(key, prev);
  });

  return Array.from(map.values())
    .map((entry) => {
      const meta = getCategoryMeta(entry.name);
      const value = sumMoney(entry.items, (t) => t.amount);
      const count = entry.items.length;
      return {
        name: entry.name,
        value,
        count,
        color: meta.color,
        icon: meta.icon,
        percent: total > 0 ? (value / total) * 100 : 0,
        avg: count > 0 ? roundMoney(value / count) : 0,
      };
    })
    .sort((a, b) => b.value - a.value);
}

export function getMonthlySeries(transactions, monthsCount = 6, endMonthKey = getMonthKey(new Date())) {
  const keys = [];
  for (let i = monthsCount - 1; i >= 0; i -= 1) {
    keys.push(shiftMonthKey(endMonthKey, -i));
  }

  return keys.map((key) => {
    const monthTxns = getMonthTransactions(transactions, key);
    const income = sumByType(monthTxns, 'income');
    const expenses = sumByType(monthTxns, 'expense');
    const savings = subtractMoney(income, expenses);
    const savingsRate = income > 0 ? (savings / income) * 100 : 0;
    return {
      monthKey: key,
      label: formatMonthLabel(key, 'short'),
      fullLabel: formatMonthLabel(key, 'long'),
      income,
      expenses,
      savings,
      savingsRate,
      count: monthTxns.length,
    };
  });
}

export function getDailySpendingSeries(transactions, monthKey) {
  const today = new Date();
  const currentMonthKey = getMonthKey(today);
  const totalDays = getDaysInMonth(monthKey);
  const lastDay = monthKey === currentMonthKey ? Math.min(totalDays, today.getDate()) : totalDays;

  const dayMap = new Map();
  transactions.forEach((t) => {
    if (t.type === 'expense' && t.date && t.date.startsWith(monthKey)) {
      const dayNum = parseInt(t.date.slice(8, 10), 10);
      if (!Number.isNaN(dayNum)) {
        const list = dayMap.get(dayNum) || [];
        list.push(t);
        dayMap.set(dayNum, list);
      }
    }
  });

  const series = [];
  let cumulative = 0;
  for (let d = 1; d <= lastDay; d += 1) {
    const list = dayMap.get(d) || [];
    const amount = sumMoney(list, (t) => t.amount);
    cumulative = roundMoney(cumulative + amount);
    series.push({
      day: d,
      label: `${d}`,
      amount,
      cumulative,
      date: `${monthKey}-${String(d).padStart(2, '0')}`,
    });
  }
  return series;
}

export function getPaymentMethodBreakdown(transactions, type = 'expense') {
  const filtered = transactions.filter((t) => t.type === type);
  const total = sumMoney(filtered, (t) => t.amount);
  const map = new Map();

  filtered.forEach((t) => {
    const method = t.paymentMethod || 'Other';
    const prev = map.get(method) || [];
    prev.push(t);
    map.set(method, prev);
  });

  return Array.from(map.entries())
    .map(([name, list]) => {
      const value = sumMoney(list, (t) => t.amount);
      return {
        name,
        value,
        count: list.length,
        percent: total > 0 ? (value / total) * 100 : 0,
      };
    })
    .sort((a, b) => b.value - a.value);
}

export function getWeekdayVsWeekend(transactions) {
  const weekday = [];
  const weekend = [];

  transactions.forEach((t) => {
    if (t.type !== 'expense' || !t.date) return;
    const [y, m, d] = t.date.slice(0, 10).split('-').map(Number);
    const day = new Date(y, m - 1, d).getDay();
    if (day === 0 || day === 6) {
      weekend.push(t);
    } else {
      weekday.push(t);
    }
  });

  const weekdayTotal = sumMoney(weekday, (t) => t.amount);
  const weekendTotal = sumMoney(weekend, (t) => t.amount);

  return [
    {
      name: 'Weekdays',
      total: weekdayTotal,
      count: weekday.length,
      avg: weekday.length > 0 ? roundMoney(weekdayTotal / weekday.length) : 0,
    },
    {
      name: 'Weekends',
      total: weekendTotal,
      count: weekend.length,
      avg: weekend.length > 0 ? roundMoney(weekendTotal / weekend.length) : 0,
    },
  ];
}

export function getBudgetSnapshot(budgets, transactions, monthKey) {
  const monthConfig = budgets?.months?.[monthKey];
  const monthlyLimit = roundMoney(monthConfig?.monthlyLimit ?? budgets?.defaultMonthlyLimit ?? 0);
  const categoriesConfig = monthConfig?.categories ?? budgets?.defaultCategories ?? {};

  const monthExpenses = transactions.filter(
    (t) => t.type === 'expense' && t.date && t.date.startsWith(monthKey)
  );

  const totalSpent = sumMoney(monthExpenses, (t) => t.amount);
  const groupedByCat = {};

  monthExpenses.forEach((t) => {
    if (!groupedByCat[t.category]) groupedByCat[t.category] = [];
    groupedByCat[t.category].push(t);
  });

  const categoryItems = Object.entries(categoriesConfig)
    .map(([category, limit]) => {
      const numericLimit = roundMoney(limit || 0);
      const list = groupedByCat[category] || [];
      const spent = sumMoney(list, (t) => t.amount);
      const remaining = subtractMoney(numericLimit, spent);
      const percent = numericLimit > 0 ? (spent / numericLimit) * 100 : 0;
      const status =
        numericLimit > 0 && spent > numericLimit
          ? 'over'
          : percent >= 80
            ? 'warning'
            : 'ok';
      return {
        category,
        limit: numericLimit,
        spent,
        remaining,
        percent,
        status,
        count: list.length,
      };
    })
    .sort((a, b) => b.percent - a.percent);

  const unbudgetedCategories = Object.entries(groupedByCat)
    .filter(([cat]) => !(cat in categoriesConfig))
    .map(([category, list]) => ({
      category,
      spent: sumMoney(list, (t) => t.amount),
      count: list.length,
    }))
    .sort((a, b) => b.spent - a.spent);

  const allocatedTotal = sumMoney(categoryItems, (c) => c.limit);
  const overallRemaining = subtractMoney(monthlyLimit, totalSpent);
  const overallPercent = monthlyLimit > 0 ? (totalSpent / monthlyLimit) * 100 : 0;
  const overallStatus =
    monthlyLimit > 0 && totalSpent > monthlyLimit
      ? 'over'
      : overallPercent >= 80
        ? 'warning'
        : 'ok';

  const alerts = categoryItems.filter((c) => c.status === 'over' || c.status === 'warning');

  return {
    monthKey,
    hasCustomConfig: Boolean(monthConfig),
    monthlyLimit,
    totalSpent,
    allocatedTotal,
    overallRemaining,
    overallPercent,
    overallStatus,
    categoryItems,
    unbudgetedCategories,
    alerts,
    overspentCount: categoryItems.filter((c) => c.status === 'over').length,
    warningCount: categoryItems.filter((c) => c.status === 'warning').length,
  };
}

/**
 * Advanced search & multi-filter engine.
 * Supports multi-term AND queries across title, notes, category, payment method,
 * numeric amount (stripped of commas/currency symbols), and ISO/formatted dates.
 */
export function filterAndSortTransactions(transactions, filters) {
  const {
    search = '',
    type = 'all',
    category = 'all',
    paymentMethod = 'all',
    datePreset = 'all',
    dateFrom = '',
    dateTo = '',
    onlyDuplicates = false,
    sortBy = 'date_desc',
  } = filters || {};

  const tokens = search
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const today = new Date();
  const currentMonthKey = getMonthKey(today);
  const lastMonthKey = shiftMonthKey(currentMonthKey, -1);

  const daysAgoISO = (days) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  let minDate = '';
  let maxDate = '';

  if (datePreset === 'this_month') {
    minDate = `${currentMonthKey}-01`;
    maxDate = `${currentMonthKey}-${String(getDaysInMonth(currentMonthKey)).padStart(2, '0')}`;
  } else if (datePreset === 'last_month') {
    minDate = `${lastMonthKey}-01`;
    maxDate = `${lastMonthKey}-${String(getDaysInMonth(lastMonthKey)).padStart(2, '0')}`;
  } else if (datePreset === 'last_30') {
    minDate = daysAgoISO(30);
  } else if (datePreset === 'last_90') {
    minDate = daysAgoISO(90);
  } else if (datePreset === 'custom') {
    minDate = dateFrom;
    maxDate = dateTo;
  }

  const duplicateIds = onlyDuplicates ? getDuplicateIdSet(transactions) : null;

  const filtered = transactions.filter((t) => {
    if (type !== 'all' && t.type !== type) return false;
    if (category !== 'all' && t.category !== category) return false;
    if (paymentMethod !== 'all' && t.paymentMethod !== paymentMethod) return false;
    if (minDate && t.date < minDate) return false;
    if (maxDate && t.date > maxDate) return false;
    if (duplicateIds && !duplicateIds.has(t.id)) return false;

    if (tokens.length > 0) {
      const formattedMedium = formatDate(t.date, 'medium').toLowerCase();
      const rawAmt = String(t.amount ?? '');
      const fixedAmt = Number(t.amount || 0).toFixed(2);
      const hay = `${t.title || ''} ${t.category || ''} ${t.notes || ''} ${t.paymentMethod || ''} ${t.type || ''} ${rawAmt} ${fixedAmt} ${t.date || ''} ${formattedMedium}`.toLowerCase();
      const matchesAll = tokens.every((tok) => {
        const strippedTok = tok.replace(/[₹$€£¥,]/g, '');
        return hay.includes(tok) || (strippedTok.length > 0 && hay.includes(strippedTok));
      });
      if (!matchesAll) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'date_asc':
        return a.date > b.date ? 1 : a.date < b.date ? -1 : 0;
      case 'amount_desc':
        return Number(b.amount) - Number(a.amount);
      case 'amount_asc':
        return Number(a.amount) - Number(b.amount);
      case 'title_asc':
        return (a.title || '').localeCompare(b.title || '');
      case 'title_desc':
        return (b.title || '').localeCompare(a.title || '');
      case 'category_asc':
        return (a.category || '').localeCompare(b.category || '');
      case 'date_desc':
      default:
        return a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || '').localeCompare(a.createdAt || '');
    }
  });
}

export function buildCustomDateReport(transactions, { startDate, endDate, type = 'all', category = 'all' }) {
  const filtered = transactions.filter((t) => {
    if (startDate && t.date < startDate) return false;
    if (endDate && t.date > endDate) return false;
    if (type !== 'all' && t.type !== type) return false;
    if (category !== 'all' && t.category !== category) return false;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const income = sumByType(sorted, 'income');
  const expenses = sumByType(sorted, 'expense');
  const netSavings = subtractMoney(income, expenses);
  const savingsRate = income > 0 ? (netSavings / income) * 100 : 0;

  let daySpan = 1;
  if (startDate && endDate && endDate >= startDate) {
    const [sy, sm, sd] = startDate.split('-').map(Number);
    const [ey, em, ed] = endDate.split('-').map(Number);
    daySpan = Math.max(
      1,
      Math.round((new Date(ey, em - 1, ed) - new Date(sy, sm - 1, sd)) / (1000 * 60 * 60 * 24)) + 1
    );
  } else if (sorted.length > 0) {
    const oldest = sorted[sorted.length - 1].date;
    const newest = sorted[0].date;
    const [sy, sm, sd] = oldest.split('-').map(Number);
    const [ey, em, ed] = newest.split('-').map(Number);
    daySpan = Math.max(
      1,
      Math.round((new Date(ey, em - 1, ed) - new Date(sy, sm - 1, sd)) / (1000 * 60 * 60 * 24)) + 1
    );
  }

  return {
    transactions: sorted,
    count: sorted.length,
    income,
    expenses,
    netSavings,
    savingsRate,
    daySpan,
    avgDailySpend: roundMoney(expenses / daySpan),
    expenseBreakdown: getCategoryBreakdown(sorted, 'expense'),
    incomeBreakdown: getCategoryBreakdown(sorted, 'income'),
  };
}

export function getTimeframeMonths(timeframe) {
  const currentMonth = getMonthKey(new Date());
  if (timeframe === '3m') return 3;
  if (timeframe === '6m') return 6;
  if (timeframe === '12m') return 12;
  if (timeframe === 'ytd') {
    const monthNum = parseInt(currentMonth.slice(5, 7), 10);
    return Math.max(1, monthNum);
  }
  return null;
}

export function getTransactionsForTimeframe(transactions, timeframe) {
  const currentMonth = getMonthKey(new Date());
  const months = getTimeframeMonths(timeframe);
  if (!months) {
    return {
      transactions,
      monthCount: Math.max(1, new Set(transactions.map((t) => getMonthKey(t.date))).size || 1),
      dayCount: (() => {
        if (transactions.length === 0) return 1;
        const dates = transactions.map((t) => t.date).filter(Boolean).sort();
        const [sy, sm, sd] = dates[0].split('-').map(Number);
        const [ey, em, ed] = dates[dates.length - 1].split('-').map(Number);
        return Math.max(
          1,
          Math.round((new Date(ey, em - 1, ed) - new Date(sy, sm - 1, sd)) / (1000 * 60 * 60 * 24)) + 1
        );
      })(),
    };
  }

  const startMonth = shiftMonthKey(currentMonth, -(months - 1));
  const startDate = `${startMonth}-01`;
  const filtered = transactions.filter((t) => t.date >= startDate);

  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [sy, sm] = startMonth.split('-').map(Number);
  const startObj = new Date(sy, sm - 1, 1);
  const dayCount = Math.max(1, Math.round((todayMidnight - startObj) / (1000 * 60 * 60 * 24)) + 1);

  return { transactions: filtered, monthCount: months, dayCount };
}
