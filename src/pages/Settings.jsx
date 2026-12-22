import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Database,
  Download,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { CURRENCIES } from '../data/categories';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { exportTransactionsToCsv, formatCurrency } from '../utils/formatters';
import { getStorageStats } from '../utils/storage';

export default function Settings() {
  const {
    transactions,
    budgets,
    goals,
    recurringRules,
    settings,
    updateSettings,
    resetDemoData,
    clearAllData,
  } = useApp();
  const toast = useToast();

  const [nameInput, setNameInput] = useState(settings.userName || '');
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    setNameInput(settings.userName || '');
  }, [settings.userName]);

  const storageStats = useMemo(
    () => getStorageStats(),
    // Recompute whenever data counts change
    [transactions.length, goals.length, recurringRules.length, budgets, settings]
  );

  const budgetCount = useMemo(() => {
    const keys = new Set(Object.keys(budgets?.defaultCategories || {}));
    Object.values(budgets?.months || {}).forEach((cfg) => {
      Object.keys(cfg?.categories || {}).forEach((cat) => keys.add(cat));
    });
    return keys.size;
  }, [budgets]);

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      toast.error('Display name cannot be empty.');
      return;
    }
    updateSettings({ userName: trimmed });
    toast.success(`Profile updated to "${trimmed}".`, 'Profile saved');
  };

  const handleCurrencyChange = (code) => {
    if (code === settings.currency) return;
    updateSettings({ currency: code });
    const meta = CURRENCIES.find((c) => c.code === code);
    toast.success(`Switched currency display to ${meta?.name} (${meta?.symbol}).`, 'Currency updated');
  };

  const handleThemeChange = (theme) => {
    if (theme === settings.theme) return;
    updateSettings({ theme });
    toast.info(`Switched to ${theme === 'dark' ? 'Dark' : 'Light'} mode.`, 'Theme updated');
  };

  const handleExportCsv = () => {
    if (transactions.length === 0) {
      toast.warning('There are no transactions to export yet.');
      return;
    }
    exportTransactionsToCsv(transactions, settings.currency, 'ledgerly-all-transactions');
    toast.success(
      `Downloaded ${transactions.length} transactions as a UTF-8 CSV file.`,
      'CSV exported'
    );
  };

  const handleResetDemo = () => {
    resetDemoData();
    toast.success(
      'Restored 6 months of realistic demo transactions, budgets, and savings goals.',
      'Demo data restored'
    );
  };

  const handleClearAll = () => {
    clearAllData();
    toast.info('All transactions, budgets, and savings goals have been cleared.', 'Data cleared');
  };

  const quotaPercent = Math.min(100, (storageStats.totalBytes / (5 * 1024 * 1024)) * 100);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Workspace Settings
        </h2>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Customize your currency, theme, profile, and local browser data.
        </p>
      </div>

      {/* Profile Preferences */}
      <section className="fintech-card p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <User className="h-[18px] w-[18px]" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Profile
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Displayed in your sidebar and dashboard greeting
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="settings-name"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Display Name
            </label>
            <input
              id="settings-name"
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Enter your name"
              className="input-field"
            />
          </div>
          <button
            type="submit"
            className="btn-primary shrink-0 cursor-pointer rounded-xl px-5 py-2.5 text-sm font-semibold"
          >
            Save Name
          </button>
        </form>
      </section>

      {/* Currency Selection */}
      <section className="fintech-card p-5 sm:p-6">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Currency Format
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Updates currency symbol and locale number formatting across all pages without altering stored numeric amounts.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CURRENCIES.map((cur) => {
            const active = settings.currency === cur.code;
            return (
              <button
                key={cur.code}
                type="button"
                onClick={() => handleCurrencyChange(cur.code)}
                className={`relative flex cursor-pointer items-center justify-between rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-500/15'
                    : 'border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50 dark:border-slate-700/80 dark:bg-slate-900/50 dark:hover:border-slate-600'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-sm font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-100">
                      {cur.symbol}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {cur.code}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {cur.name}
                      </p>
                    </div>
                  </div>
                  <p className="tabular-nums mt-2.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    Preview: {formatCurrency(124500, cur.code)}
                  </p>
                </div>
                {active && (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Appearance / Theme */}
      <section className="fintech-card p-5 sm:p-6">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Appearance
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Choose between crisp light mode and low-glare dark mode.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleThemeChange('light')}
            className={`cursor-pointer overflow-hidden rounded-2xl border p-4 text-left transition-all ${
              settings.theme === 'light'
                ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
            }`}
          >
            <div className="mb-3 flex h-20 flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <div className="flex items-center justify-between">
                <span className="h-2 w-12 rounded-full bg-indigo-600" />
                <span className="h-2 w-6 rounded-full bg-slate-300" />
              </div>
              <div className="grid flex-1 grid-cols-3 gap-1.5">
                <span className="rounded-md bg-white shadow-xs" />
                <span className="rounded-md bg-white shadow-xs" />
                <span className="rounded-md bg-white shadow-xs" />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Sun className="h-4 w-4 text-amber-500" />
                Light Mode
              </span>
              {settings.theme === 'light' && (
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                  Active
                </span>
              )}
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleThemeChange('dark')}
            className={`cursor-pointer overflow-hidden rounded-2xl border p-4 text-left transition-all ${
              settings.theme === 'dark'
                ? 'border-indigo-500 ring-2 ring-indigo-500/25'
                : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
            }`}
          >
            <div className="mb-3 flex h-20 flex-col gap-2 rounded-xl border border-slate-700 bg-[#0B0F19] p-2.5">
              <div className="flex items-center justify-between">
                <span className="h-2 w-12 rounded-full bg-indigo-500" />
                <span className="h-2 w-6 rounded-full bg-slate-600" />
              </div>
              <div className="grid flex-1 grid-cols-3 gap-1.5">
                <span className="rounded-md bg-slate-800" />
                <span className="rounded-md bg-slate-800" />
                <span className="rounded-md bg-slate-800" />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Moon className="h-4 w-4 text-indigo-400" />
                Dark Mode
              </span>
              {settings.theme === 'dark' && (
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                  Active
                </span>
              )}
            </div>
          </button>
        </div>
      </section>

      {/* Data Management */}
      <section className="fintech-card p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
            <Database className="h-[18px] w-[18px]" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Data Management
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All records live strictly inside your browser&apos;s LocalStorage.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {/* Export CSV */}
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/35 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                Export Transactions as CSV
              </h4>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Download all {transactions.length} transactions in an Excel-compatible UTF-8 spreadsheet.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 shadow-xs transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>

          {/* Reset Demo Data */}
          <div className="flex flex-col gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/10 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                Reset Demo Data
              </h4>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Restore the curated 6-month portfolio dataset including sample budgets and savings goals.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-xs font-semibold text-indigo-700 shadow-xs transition-colors hover:bg-indigo-50 dark:border-indigo-500/40 dark:bg-slate-900 dark:text-indigo-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo
            </button>
          </div>

          {/* Clear Application Data */}
          <div className="flex flex-col gap-3 rounded-2xl border border-rose-200/80 bg-rose-50/60 p-4 dark:border-rose-500/25 dark:bg-rose-500/10 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h4 className="text-sm font-semibold text-rose-900 dark:text-rose-200">
                Clear Application Data
              </h4>
              <p className="mt-0.5 text-xs text-rose-700/85 dark:text-rose-300/85">
                Permanently remove all transactions, budgets, and savings goals to start from a clean slate.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Data
            </button>
          </div>
        </div>
      </section>

      {/* Local Storage Summary */}
      <section className="fintech-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            Privacy & Local Storage Health
          </div>
          <span className="tabular-nums text-xs font-semibold text-slate-500 dark:text-slate-400">
            {storageStats.totalKB} KB used of ~5 MB
          </span>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
            style={{ width: `${Math.max(1.5, quotaPercent)}%` }}
          />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/45">
            <p className="tabular-nums text-lg font-bold text-slate-900 dark:text-white">
              {transactions.length}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Transactions</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/45">
            <p className="tabular-nums text-lg font-bold text-slate-900 dark:text-white">
              {budgetCount}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Budget Categories</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/45">
            <p className="tabular-nums text-lg font-bold text-slate-900 dark:text-white">
              {goals.length}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Savings Goals</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/45">
            <p className="tabular-nums text-lg font-bold text-slate-900 dark:text-white">
              {recurringRules.length}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Recurring Rules</p>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={handleResetDemo}
        title="Reset Demo Data?"
        description="This will replace your current transactions, budgets, savings goals, and recurring rules with the default 6-month Ledgerly demo dataset. Your currency and theme preferences will be kept."
        confirmLabel="Restore Demo Data"
        variant="primary"
      />

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={handleClearAll}
        title="Clear All Application Data?"
        description="This will permanently delete every transaction, budget, savings goal, and recurring rule stored in your browser. Consider exporting a CSV backup first."
        confirmLabel="Yes, Clear Everything"
        variant="danger"
      />
    </div>
  );
}
