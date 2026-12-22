import {
  ALL_CATEGORIES,
  CURRENCIES,
  EXPENSE_CATEGORIES,
  GOAL_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '../data/categories';

export const MAX_TRANSACTION_AMOUNT = 1_000_000_000; // 1 billion safety cap

// --- Precision monetary arithmetic (integer minor units / 2 decimals) ---

export function toMinorUnits(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100);
}

export function fromMinorUnits(minor) {
  if (!Number.isFinite(minor)) return 0;
  return Number((minor / 100).toFixed(2));
}

export function roundMoney(value) {
  return fromMinorUnits(toMinorUnits(value));
}

export function addMoney(a, b) {
  return fromMinorUnits(toMinorUnits(a) + toMinorUnits(b));
}

export function subtractMoney(a, b) {
  return fromMinorUnits(toMinorUnits(a) - toMinorUnits(b));
}

export function sumMoney(items, selector = (x) => x) {
  const minorSum = items.reduce((acc, item) => acc + toMinorUnits(selector(item)), 0);
  return fromMinorUnits(minorSum);
}

// --- Date validation & parsing (local-timezone safe) ---

export function isValidISODate(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  if (y < 1900 || y > 2150 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return (
    dt.getFullYear() === y &&
    dt.getMonth() === m - 1 &&
    dt.getDate() === d
  );
}

export function parseLocalDate(isoStr) {
  if (!isValidISODate(isoStr)) return null;
  const [y, m, d] = isoStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatLocalISO(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function normalizeDateInput(raw) {
  if (!raw) return null;
  const s = String(raw).trim();
  if (isValidISODate(s)) return s;

  // YYYY/MM/DD or YYYY.MM.DD
  let match = s.match(/^(\d{4})[/.](\d{1,2})[/.](\d{1,2})$/);
  if (match) {
    const iso = `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`;
    return isValidISODate(iso) ? iso : null;
  }

  // DD-MM-YYYY or DD/MM/YYYY (common in India / UK)
  match = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (match) {
    const a = Number(match[1]);
    const b = Number(match[2]);
    // Prefer DD-MM-YYYY unless second part > 12
    const day = b > 12 ? b : a;
    const month = b > 12 ? a : b;
    const iso = `${match[3]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return isValidISODate(iso) ? iso : null;
  }

  // ISO timestamp string e.g. 2026-12-20T10:30:00Z
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
    const prefix = s.slice(0, 10);
    return isValidISODate(prefix) ? prefix : null;
  }

  return null;
}

// --- Category & amount normalization ---

export function isValidAmount(raw) {
  if (raw === null || raw === undefined || raw === '') return false;
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 && num <= MAX_TRANSACTION_AMOUNT;
}

export function parseCsvAmount(raw) {
  if (raw === null || raw === undefined) return { valid: false, value: 0, wasNegative: false };
  const cleaned = String(raw)
    .trim()
    .replace(/[₹$€£¥,\s]/g, '');
  if (!cleaned) return { valid: false, value: 0, wasNegative: false };

  // Handle parentheses accounting notation e.g. (500.00)
  const parenMatch = cleaned.match(/^\((.+)\)$/);
  const normalized = parenMatch ? `-${parenMatch[1]}` : cleaned;
  const num = Number(normalized);

  if (!Number.isFinite(num) || num === 0) {
    return { valid: false, value: 0, wasNegative: false };
  }
  const absVal = roundMoney(Math.abs(num));
  if (absVal <= 0 || absVal > MAX_TRANSACTION_AMOUNT) {
    return { valid: false, value: 0, wasNegative: num < 0 };
  }
  return { valid: true, value: absVal, wasNegative: num < 0 };
}

export function resolveCategory(rawCategory, type = 'expense') {
  const targetList = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const trimmed = String(rawCategory || '').trim().toLowerCase();
  if (!trimmed) {
    return { category: null, matched: false };
  }

  const exactInType = targetList.find(
    (c) => c.id.toLowerCase() === trimmed || c.label.toLowerCase() === trimmed
  );
  if (exactInType) return { category: exactInType.id, matched: true };

  // Common synonym mapping for imported CSVs
  const synonyms = {
    food: 'Food & Dining',
    dining: 'Food & Dining',
    restaurant: 'Food & Dining',
    restaurants: 'Food & Dining',
    cafe: 'Food & Dining',
    coffee: 'Food & Dining',
    grocery: 'Groceries',
    supermarket: 'Groceries',
    rent: 'Housing',
    mortgage: 'Housing',
    transport: 'Transportation',
    commute: 'Transportation',
    fuel: 'Transportation',
    uber: 'Transportation',
    cab: 'Transportation',
    utilities: 'Bills & Utilities',
    bills: 'Bills & Utilities',
    bill: 'Bills & Utilities',
    electricity: 'Bills & Utilities',
    internet: 'Bills & Utilities',
    phone: 'Bills & Utilities',
    healthcare: 'Health',
    medical: 'Health',
    fitness: 'Health',
    gym: 'Health',
    pharmacy: 'Health',
    shopping: 'Shopping',
    clothes: 'Shopping',
    apparel: 'Shopping',
    movies: 'Entertainment',
    subscriptions: 'Entertainment',
    streaming: 'Entertainment',
    course: 'Education',
    books: 'Education',
    tuition: 'Education',
    flight: 'Travel',
    hotel: 'Travel',
    vacation: 'Travel',
    salary: 'Salary',
    payroll: 'Salary',
    wages: 'Salary',
    freelance: 'Freelance',
    consulting: 'Freelance',
    investment: 'Investments',
    stocks: 'Investments',
    dividend: 'Dividends',
    cashback: 'Refund',
    refund: 'Refund',
    gift: 'Gift',
    bonus: 'Other Income',
    misc: type === 'income' ? 'Other Income' : 'Other Expense',
    other: type === 'income' ? 'Other Income' : 'Other Expense',
  };

  if (synonyms[trimmed]) {
    const candidate = synonyms[trimmed];
    if (targetList.some((c) => c.id === candidate)) {
      return { category: candidate, matched: true };
    }
  }

  return { category: null, matched: false };
}

export function resolvePaymentMethod(raw) {
  const trimmed = String(raw || '').trim().toLowerCase();
  if (!trimmed) return 'UPI';
  const match = PAYMENT_METHODS.find((m) => m.toLowerCase() === trimmed);
  if (match) return match;
  if (trimmed.includes('upi') || trimmed.includes('gpay') || trimmed.includes('phonepe') || trimmed.includes('paytm')) return 'UPI';
  if (trimmed.includes('credit')) return 'Credit Card';
  if (trimmed.includes('debit')) return 'Debit Card';
  if (trimmed.includes('bank') || trimmed.includes('neft') || trimmed.includes('imps') || trimmed.includes('transfer')) return 'Bank Transfer';
  if (trimmed.includes('net')) return 'Net Banking';
  if (trimmed.includes('cash')) return 'Cash';
  if (trimmed.includes('wallet')) return 'Digital Wallet';
  return 'UPI';
}

// --- Duplicate detection ---

export function buildDuplicateSignature(txn) {
  const title = String(txn.title || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  const amountMinor = toMinorUnits(txn.amount);
  const type = txn.type === 'income' ? 'income' : 'expense';
  const date = String(txn.date || '').slice(0, 10);
  const category = String(txn.category || '').trim().toLowerCase();
  return `${date}|${type}|${amountMinor}|${category}|${title}`;
}

export function findDuplicateMatches(candidate, transactions, excludeId = null) {
  if (!candidate || !candidate.title || !isValidAmount(candidate.amount) || !isValidISODate(candidate.date)) {
    return [];
  }
  const candSig = buildDuplicateSignature(candidate);
  return transactions.filter((t) => {
    if (excludeId && t.id === excludeId) return false;
    return buildDuplicateSignature(t) === candSig;
  });
}

export function getDuplicateIdSet(transactions) {
  const counts = new Map();
  transactions.forEach((t) => {
    const sig = buildDuplicateSignature(t);
    counts.set(sig, (counts.get(sig) || 0) + 1);
  });

  const duplicateIds = new Set();
  transactions.forEach((t) => {
    const sig = buildDuplicateSignature(t);
    if ((counts.get(sig) || 0) > 1) {
      duplicateIds.add(t.id);
    }
  });
  return duplicateIds;
}

// --- LocalStorage Schema Sanitizers (preserve valid user records safely) ---

const VALID_TYPES = new Set(['income', 'expense']);
const VALID_FREQUENCIES = new Set(['daily', 'weekly', 'monthly']);
const VALID_CURRENCIES = new Set(CURRENCIES.map((c) => c.code));
const VALID_GOAL_CATS = new Set(GOAL_CATEGORIES.map((c) => c.id));
const ALL_CAT_IDS = new Set(ALL_CATEGORIES.map((c) => c.id));

export function sanitizeTransactions(raw) {
  if (!Array.isArray(raw)) return { items: [], dropped: raw ? 1 : 0 };
  const items = [];
  let dropped = 0;

  raw.forEach((entry, idx) => {
    if (!entry || typeof entry !== 'object') {
      dropped += 1;
      return;
    }
    const title = String(entry.title || '').trim();
    const type = VALID_TYPES.has(entry.type) ? entry.type : null;
    const amount = roundMoney(entry.amount);
    const date = normalizeDateInput(entry.date);

    if (!title || !type || !Number.isFinite(amount) || amount <= 0 || amount > MAX_TRANSACTION_AMOUNT || !date) {
      dropped += 1;
      return;
    }

    const fallbackCat = type === 'income' ? 'Other Income' : 'Other Expense';
    const category = ALL_CAT_IDS.has(entry.category)
      ? entry.category
      : resolveCategory(entry.category, type).category || fallbackCat;

    items.push({
      id: typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : `txn_rec_${idx}_${Date.now()}`,
      title: title.slice(0, 120),
      amount,
      type,
      category,
      date,
      paymentMethod: typeof entry.paymentMethod === 'string' && entry.paymentMethod.trim() ? entry.paymentMethod.trim() : 'UPI',
      notes: typeof entry.notes === 'string' ? entry.notes.slice(0, 500) : '',
      createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : `${date}T00:00:00.000Z`,
      ...(typeof entry.updatedAt === 'string' ? { updatedAt: entry.updatedAt } : {}),
      ...(typeof entry.recurringRuleId === 'string' ? { recurringRuleId: entry.recurringRuleId } : {}),
      ...(typeof entry.recurringKey === 'string' ? { recurringKey: entry.recurringKey } : {}),
      ...(typeof entry.importedAt === 'string' ? { importedAt: entry.importedAt } : {}),
    });
  });

  return { items, dropped };
}

export function sanitizeBudgets(raw) {
  const empty = { defaultMonthlyLimit: 0, defaultCategories: {}, months: {} };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return empty;

  const cleanLimit = (v) => {
    const n = roundMoney(v);
    return Number.isFinite(n) && n >= 0 && n <= MAX_TRANSACTION_AMOUNT ? n : 0;
  };

  const cleanCategoryMap = (obj) => {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
    const out = {};
    Object.entries(obj).forEach(([cat, val]) => {
      const n = cleanLimit(val);
      if (cat && n > 0) out[cat] = n;
    });
    return out;
  };

  const months = {};
  if (raw.months && typeof raw.months === 'object' && !Array.isArray(raw.months)) {
    Object.entries(raw.months).forEach(([mKey, cfg]) => {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mKey) || !cfg || typeof cfg !== 'object') return;
      months[mKey] = {
        monthlyLimit: cleanLimit(cfg.monthlyLimit),
        categories: cleanCategoryMap(cfg.categories),
      };
    });
  }

  return {
    defaultMonthlyLimit: cleanLimit(raw.defaultMonthlyLimit),
    defaultCategories: cleanCategoryMap(raw.defaultCategories),
    months,
  };
}

export function sanitizeGoals(raw) {
  if (!Array.isArray(raw)) return { items: [], dropped: raw ? 1 : 0 };
  const items = [];
  let dropped = 0;

  raw.forEach((g, idx) => {
    if (!g || typeof g !== 'object') {
      dropped += 1;
      return;
    }
    const name = String(g.name || '').trim();
    const targetAmount = roundMoney(g.targetAmount);
    const currentAmount = Math.max(0, roundMoney(g.currentAmount || 0));
    const deadline = normalizeDateInput(g.deadline);
    if (!name || targetAmount <= 0 || targetAmount > MAX_TRANSACTION_AMOUNT || !deadline) {
      dropped += 1;
      return;
    }
    items.push({
      id: typeof g.id === 'string' && g.id.trim() ? g.id.trim() : `goal_rec_${idx}_${Date.now()}`,
      name: name.slice(0, 100),
      targetAmount,
      currentAmount: Math.min(currentAmount, MAX_TRANSACTION_AMOUNT),
      deadline,
      category: VALID_GOAL_CATS.has(g.category) ? g.category : 'Other',
      color: typeof g.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(g.color) ? g.color : '#4f46e5',
      notes: typeof g.notes === 'string' ? g.notes.slice(0, 400) : '',
      createdAt: typeof g.createdAt === 'string' ? g.createdAt : new Date().toISOString(),
      ...(typeof g.updatedAt === 'string' ? { updatedAt: g.updatedAt } : {}),
    });
  });

  return { items, dropped };
}

export function sanitizeRecurring(raw) {
  if (!Array.isArray(raw)) return { items: [], dropped: raw ? 1 : 0 };
  const items = [];
  let dropped = 0;

  raw.forEach((r, idx) => {
    if (!r || typeof r !== 'object') {
      dropped += 1;
      return;
    }
    const title = String(r.title || '').trim();
    const amount = roundMoney(r.amount);
    const type = VALID_TYPES.has(r.type) ? r.type : null;
    const frequency = VALID_FREQUENCIES.has(r.frequency) ? r.frequency : null;
    const startDate = normalizeDateInput(r.startDate);
    const nextDate = normalizeDateInput(r.nextDate) || startDate;
    const endDate = r.endDate ? normalizeDateInput(r.endDate) : '';

    if (!title || !type || !frequency || amount <= 0 || amount > MAX_TRANSACTION_AMOUNT || !startDate || !nextDate) {
      dropped += 1;
      return;
    }

    const fallbackCat = type === 'income' ? 'Other Income' : 'Other Expense';
    const category = ALL_CAT_IDS.has(r.category)
      ? r.category
      : resolveCategory(r.category, type).category || fallbackCat;

    items.push({
      id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : `rec_${idx}_${Date.now()}`,
      title: title.slice(0, 120),
      amount,
      type,
      category,
      paymentMethod: typeof r.paymentMethod === 'string' && r.paymentMethod.trim() ? r.paymentMethod.trim() : 'Bank Transfer',
      frequency,
      startDate,
      nextDate,
      endDate: endDate && endDate >= startDate ? endDate : '',
      notes: typeof r.notes === 'string' ? r.notes.slice(0, 500) : '',
      active: r.active !== false,
      lastGeneratedDate: normalizeDateInput(r.lastGeneratedDate) || '',
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
      ...(typeof r.updatedAt === 'string' ? { updatedAt: r.updatedAt } : {}),
    });
  });

  return { items, dropped };
}

export function sanitizeSettings(raw, defaults) {
  const base = { ...defaults };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  return {
    ...base,
    currency: VALID_CURRENCIES.has(raw.currency) ? raw.currency : base.currency,
    theme: raw.theme === 'dark' ? 'dark' : 'light',
    userName:
      typeof raw.userName === 'string' && raw.userName.trim()
        ? raw.userName.trim().slice(0, 80)
        : base.userName,
    email: typeof raw.email === 'string' && raw.email.trim() ? raw.email.trim() : base.email,
  };
}
