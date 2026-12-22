import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DEFAULT_SETTINGS,
  createDemoBudgets,
  createDemoGoals,
  createDemoRecurringRules,
  createDemoTransactions,
} from '../data/demoData';
import { getMonthKey, getTodayISO } from '../utils/formatters';
import { processDueRecurringRules } from '../utils/recurring';
import {
  STORAGE_KEYS,
  generateId,
  isStorageAvailable,
  readStorage,
  writeStorage,
} from '../utils/storage';
import {
  addMoney,
  roundMoney,
  sanitizeBudgets,
  sanitizeGoals,
  sanitizeRecurring,
  sanitizeSettings,
  sanitizeTransactions,
} from '../utils/validation';
import { useToast } from './ToastContext';

const AppContext = createContext(null);

function loadInitialState() {
  const storageAvailable = isStorageAvailable();
  const initRead = readStorage(STORAGE_KEYS.initialized, false);
  const isInitialized = Boolean(initRead.value);
  const settingsRead = readStorage(STORAGE_KEYS.settings, null);
  const settings = sanitizeSettings(settingsRead.value, DEFAULT_SETTINGS);

  let corruptedKeys = 0;
  let droppedRecords = 0;
  if (settingsRead.corrupted) corruptedKeys += 1;

  if (!isInitialized) {
    const transactions = createDemoTransactions();
    const budgets = createDemoBudgets();
    const goals = createDemoGoals();
    const recurringRules = createDemoRecurringRules();
    if (storageAvailable) {
      writeStorage(STORAGE_KEYS.transactions, transactions);
      writeStorage(STORAGE_KEYS.budgets, budgets);
      writeStorage(STORAGE_KEYS.goals, goals);
      writeStorage(STORAGE_KEYS.recurring, recurringRules);
      writeStorage(STORAGE_KEYS.settings, settings);
      writeStorage(STORAGE_KEYS.initialized, true);
    }
    return {
      transactions,
      budgets,
      goals,
      recurringRules,
      settings,
      generatedRecurringCount: 0,
      storageAvailable,
      corruptedKeys,
      droppedRecords,
    };
  }

  // Existing user: preserve every valid record safely!
  const txnRead = readStorage(STORAGE_KEYS.transactions, []);
  const budRead = readStorage(STORAGE_KEYS.budgets, null);
  const goalRead = readStorage(STORAGE_KEYS.goals, []);
  const recRead = readStorage(STORAGE_KEYS.recurring, []);

  if (txnRead.corrupted) corruptedKeys += 1;
  if (budRead.corrupted) corruptedKeys += 1;
  if (goalRead.corrupted) corruptedKeys += 1;
  if (recRead.corrupted) corruptedKeys += 1;

  const cleanTxns = sanitizeTransactions(txnRead.value);
  const cleanGoals = sanitizeGoals(goalRead.value);
  const cleanRec = sanitizeRecurring(recRead.value);
  const cleanBudgets = sanitizeBudgets(budRead.value);

  droppedRecords = cleanTxns.dropped + cleanGoals.dropped + cleanRec.dropped;

  // Idempotently process due recurring rules on app open
  const todayIso = getTodayISO();
  const { updatedRules, newTransactions, generatedCount } = processDueRecurringRules(
    cleanRec.items,
    cleanTxns.items,
    todayIso
  );

  const mergedTransactions =
    generatedCount > 0 ? [...newTransactions, ...cleanTxns.items] : cleanTxns.items;

  return {
    transactions: mergedTransactions,
    budgets: cleanBudgets,
    goals: cleanGoals.items,
    recurringRules: updatedRules,
    settings,
    generatedRecurringCount: generatedCount,
    storageAvailable,
    corruptedKeys,
    droppedRecords,
  };
}

export function AppProvider({ children }) {
  const toast = useToast();
  const initial = useMemo(() => loadInitialState(), []);
  const startupNoticeRef = useRef(false);

  const [transactions, setTransactions] = useState(initial.transactions);
  const [budgets, setBudgets] = useState(initial.budgets);
  const [goals, setGoals] = useState(initial.goals);
  const [recurringRules, setRecurringRules] = useState(initial.recurringRules);
  const [settings, setSettings] = useState(initial.settings);
  const [storageError, setStorageError] = useState(
    initial.storageAvailable ? null : 'LocalStorage is unavailable. Changes will only last for this session.'
  );

  // Global Quick Add / Edit transaction modal state
  const [transactionModalState, setTransactionModalState] = useState({
    open: false,
    transaction: null,
    defaultType: 'expense',
  });

  // One-time startup notifications for recurring auto-logs or data recovery
  useEffect(() => {
    if (startupNoticeRef.current) return;
    startupNoticeRef.current = true;

    if (initial.generatedRecurringCount > 0) {
      toast.info(
        `Automatically recorded ${initial.generatedRecurringCount} due recurring transaction${initial.generatedRecurringCount > 1 ? 's' : ''}.`,
        'Recurring updated'
      );
    }
    if (initial.corruptedKeys > 0 || initial.droppedRecords > 0) {
      toast.warning(
        `Recovered safely from malformed browser data (${initial.corruptedKeys} corrupted store(s), ${initial.droppedRecords} invalid record(s) skipped). Valid data was preserved.`,
        'Data recovery'
      );
    }
    if (!initial.storageAvailable) {
      toast.warning(
        'Browser LocalStorage is disabled or blocked. Your changes will not persist after closing this tab.',
        'Storage unavailable'
      );
    }
  }, [initial, toast]);

  // Persist slices safely with quota / error tracking
  const persist = useCallback((key, value) => {
    const res = writeStorage(key, value);
    if (!res.ok) {
      setStorageError(res.error);
    }
  }, []);

  useEffect(() => {
    persist(STORAGE_KEYS.transactions, transactions);
  }, [transactions, persist]);

  useEffect(() => {
    persist(STORAGE_KEYS.budgets, budgets);
  }, [budgets, persist]);

  useEffect(() => {
    persist(STORAGE_KEYS.goals, goals);
  }, [goals, persist]);

  useEffect(() => {
    persist(STORAGE_KEYS.recurring, recurringRules);
  }, [recurringRules, persist]);

  useEffect(() => {
    persist(STORAGE_KEYS.settings, settings);
  }, [settings, persist]);

  // Apply dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Transaction modal controls
  const openAddTransaction = useCallback((defaultType = 'expense') => {
    setTransactionModalState({ open: true, transaction: null, defaultType });
  }, []);

  const openEditTransaction = useCallback((transaction) => {
    setTransactionModalState({
      open: true,
      transaction,
      defaultType: transaction?.type || 'expense',
    });
  }, []);

  const closeTransactionModal = useCallback(() => {
    setTransactionModalState((prev) => ({ ...prev, open: false }));
  }, []);

  // Transaction CRUD
  const addTransaction = useCallback((data) => {
    const newTxn = {
      id: generateId('txn'),
      title: data.title.trim(),
      amount: roundMoney(data.amount),
      type: data.type,
      category: data.category,
      date: data.date,
      paymentMethod: data.paymentMethod || 'UPI',
      notes: (data.notes || '').trim(),
      createdAt: new Date().toISOString(),
    };
    setTransactions((prev) => [newTxn, ...prev]);
    return newTxn;
  }, []);

  const updateTransaction = useCallback((id, data) => {
    setTransactions((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              title: data.title.trim(),
              amount: roundMoney(data.amount),
              type: data.type,
              category: data.category,
              date: data.date,
              paymentMethod: data.paymentMethod || 'UPI',
              notes: (data.notes || '').trim(),
              updatedAt: new Date().toISOString(),
            }
          : t
      )
    );
  }, []);

  const deleteTransaction = useCallback((id) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const bulkDeleteTransactions = useCallback((ids) => {
    const idSet = new Set(ids);
    setTransactions((prev) => prev.filter((t) => !idSet.has(t.id)));
  }, []);

  const importTransactions = useCallback((records) => {
    if (!Array.isArray(records) || records.length === 0) return 0;
    const timestamp = new Date().toISOString();
    const mapped = records.map((r) => ({
      id: generateId('txn_csv'),
      title: String(r.title).trim(),
      amount: roundMoney(r.amount),
      type: r.type,
      category: r.category,
      date: r.date,
      paymentMethod: r.paymentMethod || 'UPI',
      notes: String(r.notes || '').trim(),
      importedAt: timestamp,
      createdAt: timestamp,
    }));
    setTransactions((prev) => [...mapped, ...prev]);
    return mapped.length;
  }, []);

  // Recurring Transaction CRUD + manual/on-demand processing
  const runDueRecurringCheck = useCallback((rulesSnapshot, txnsSnapshot) => {
    const { updatedRules, newTransactions, generatedCount } = processDueRecurringRules(
      rulesSnapshot,
      txnsSnapshot,
      getTodayISO()
    );
    if (generatedCount > 0) {
      setRecurringRules(updatedRules);
      setTransactions((prev) => {
        const existingKeys = new Set(prev.map((t) => t.recurringKey).filter(Boolean));
        const uniqueNew = newTransactions.filter((nt) => !existingKeys.has(nt.recurringKey));
        return uniqueNew.length > 0 ? [...uniqueNew, ...prev] : prev;
      });
    }
    return generatedCount;
  }, []);

  const addRecurringRule = useCallback((data) => {
    const rule = {
      id: generateId('rec'),
      title: data.title.trim(),
      amount: roundMoney(data.amount),
      type: data.type,
      category: data.category,
      paymentMethod: data.paymentMethod || 'Bank Transfer',
      frequency: data.frequency || 'monthly',
      startDate: data.startDate,
      nextDate: data.startDate,
      endDate: data.endDate || '',
      notes: (data.notes || '').trim(),
      active: data.active !== false,
      lastGeneratedDate: '',
      createdAt: new Date().toISOString(),
    };

    // If startDate is already <= today and active, process immediately without duplicates
    if (rule.active && rule.startDate <= getTodayISO()) {
      const { updatedRules, newTransactions } = processDueRecurringRules(
        [rule],
        transactions,
        getTodayISO()
      );
      setRecurringRules((prev) => [updatedRules[0], ...prev]);
      if (newTransactions.length > 0) {
        setTransactions((prev) => {
          const existingKeys = new Set(prev.map((t) => t.recurringKey).filter(Boolean));
          const uniqueNew = newTransactions.filter((nt) => !existingKeys.has(nt.recurringKey));
          return uniqueNew.length > 0 ? [...uniqueNew, ...prev] : prev;
        });
      }
      return { rule: updatedRules[0], generatedCount: newTransactions.length };
    }

    setRecurringRules((prev) => [rule, ...prev]);
    return { rule, generatedCount: 0 };
  }, [transactions]);

  const updateRecurringRule = useCallback((id, data) => {
    setRecurringRules((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        return {
          ...r,
          title: data.title.trim(),
          amount: roundMoney(data.amount),
          type: data.type,
          category: data.category,
          paymentMethod: data.paymentMethod || 'Bank Transfer',
          frequency: data.frequency || 'monthly',
          startDate: data.startDate,
          nextDate: data.nextDate || data.startDate,
          endDate: data.endDate || '',
          notes: (data.notes || '').trim(),
          active: data.active !== false,
          updatedAt: new Date().toISOString(),
        };
      })
    );
  }, []);

  const toggleRecurringRule = useCallback((id) => {
    setRecurringRules((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, active: !r.active, updatedAt: new Date().toISOString() }
          : r
      )
    );
  }, []);

  const deleteRecurringRule = useCallback((id) => {
    setRecurringRules((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const runRecurringNow = useCallback(() => {
    return runDueRecurringCheck(recurringRules, transactions);
  }, [runDueRecurringCheck, recurringRules, transactions]);

  // Budget CRUD
  const ensureMonthBudget = (prev, monthKey) => {
    const existing = prev.months?.[monthKey];
    if (existing) {
      return {
        monthlyLimit: existing.monthlyLimit ?? prev.defaultMonthlyLimit ?? 0,
        categories: { ...(existing.categories || {}) },
      };
    }
    return {
      monthlyLimit: prev.defaultMonthlyLimit ?? 0,
      categories: { ...(prev.defaultCategories || {}) },
    };
  };

  const setMonthlyBudgetLimit = useCallback((monthKey, limit) => {
    const numeric = Math.max(0, roundMoney(limit));
    setBudgets((prev) => {
      const current = ensureMonthBudget(prev, monthKey);
      return {
        ...prev,
        defaultMonthlyLimit:
          monthKey === getMonthKey(new Date()) ? numeric : prev.defaultMonthlyLimit,
        months: {
          ...(prev.months || {}),
          [monthKey]: {
            ...current,
            monthlyLimit: numeric,
          },
        },
      };
    });
  }, []);

  const upsertCategoryBudget = useCallback((monthKey, category, limit) => {
    const numeric = Math.max(0, roundMoney(limit));
    setBudgets((prev) => {
      const current = ensureMonthBudget(prev, monthKey);
      return {
        ...prev,
        months: {
          ...(prev.months || {}),
          [monthKey]: {
            ...current,
            categories: {
              ...current.categories,
              [category]: numeric,
            },
          },
        },
      };
    });
  }, []);

  const deleteCategoryBudget = useCallback((monthKey, category) => {
    setBudgets((prev) => {
      const current = ensureMonthBudget(prev, monthKey);
      const nextCategories = { ...current.categories };
      delete nextCategories[category];
      return {
        ...prev,
        months: {
          ...(prev.months || {}),
          [monthKey]: {
            ...current,
            categories: nextCategories,
          },
        },
      };
    });
  }, []);

  const copyBudgetsFromMonth = useCallback((sourceMonthKey, targetMonthKey) => {
    setBudgets((prev) => {
      const source = ensureMonthBudget(prev, sourceMonthKey);
      return {
        ...prev,
        months: {
          ...(prev.months || {}),
          [targetMonthKey]: {
            monthlyLimit: source.monthlyLimit,
            categories: { ...source.categories },
          },
        },
      };
    });
  }, []);

  // Savings Goals CRUD
  const addGoal = useCallback((data) => {
    const newGoal = {
      id: generateId('goal'),
      name: data.name.trim(),
      targetAmount: roundMoney(data.targetAmount),
      currentAmount: Math.max(0, roundMoney(data.currentAmount || 0)),
      deadline: data.deadline,
      category: data.category || 'Other',
      color: data.color || '#4f46e5',
      notes: (data.notes || '').trim(),
      createdAt: new Date().toISOString(),
    };
    setGoals((prev) => [newGoal, ...prev]);
    return newGoal;
  }, []);

  const updateGoal = useCallback((id, data) => {
    setGoals((prev) =>
      prev.map((g) =>
        g.id === id
          ? {
              ...g,
              name: data.name.trim(),
              targetAmount: roundMoney(data.targetAmount),
              currentAmount: Math.max(0, roundMoney(data.currentAmount || 0)),
              deadline: data.deadline,
              category: data.category || 'Other',
              color: data.color || '#4f46e5',
              notes: (data.notes || '').trim(),
              updatedAt: new Date().toISOString(),
            }
          : g
      )
    );
  }, []);

  const adjustGoalAmount = useCallback((id, delta) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== id) return g;
        const nextAmount = Math.max(0, addMoney(g.currentAmount, delta));
        return { ...g, currentAmount: nextAmount, updatedAt: new Date().toISOString() };
      })
    );
  }, []);

  const deleteGoal = useCallback((id) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
  }, []);

  // Settings
  const updateSettings = useCallback((patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  // Data management
  const resetDemoData = useCallback(() => {
    setTransactions(createDemoTransactions());
    setBudgets(createDemoBudgets());
    setGoals(createDemoGoals());
    setRecurringRules(createDemoRecurringRules());
    persist(STORAGE_KEYS.initialized, true);
  }, [persist]);

  const clearAllData = useCallback(() => {
    setTransactions([]);
    setBudgets({
      defaultMonthlyLimit: 0,
      defaultCategories: {},
      months: {},
    });
    setGoals([]);
    setRecurringRules([]);
    persist(STORAGE_KEYS.initialized, true);
  }, [persist]);

  const value = useMemo(
    () => ({
      transactions,
      budgets,
      goals,
      recurringRules,
      settings,
      storageError,
      transactionModalState,
      openAddTransaction,
      openEditTransaction,
      closeTransactionModal,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      bulkDeleteTransactions,
      importTransactions,
      addRecurringRule,
      updateRecurringRule,
      toggleRecurringRule,
      deleteRecurringRule,
      runRecurringNow,
      setMonthlyBudgetLimit,
      upsertCategoryBudget,
      deleteCategoryBudget,
      copyBudgetsFromMonth,
      addGoal,
      updateGoal,
      adjustGoalAmount,
      deleteGoal,
      updateSettings,
      toggleTheme,
      resetDemoData,
      clearAllData,
    }),
    [
      transactions,
      budgets,
      goals,
      recurringRules,
      settings,
      storageError,
      transactionModalState,
      openAddTransaction,
      openEditTransaction,
      closeTransactionModal,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      bulkDeleteTransactions,
      importTransactions,
      addRecurringRule,
      updateRecurringRule,
      toggleRecurringRule,
      deleteRecurringRule,
      runRecurringNow,
      setMonthlyBudgetLimit,
      upsertCategoryBudget,
      deleteCategoryBudget,
      copyBudgetsFromMonth,
      addGoal,
      updateGoal,
      adjustGoalAmount,
      deleteGoal,
      updateSettings,
      toggleTheme,
      resetDemoData,
      clearAllData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
