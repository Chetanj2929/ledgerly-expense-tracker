import React, { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import { EXPENSE_CATEGORIES, getCurrencyMeta } from '../../data/categories';
import { formatCurrency, formatMonthLabel } from '../../utils/formatters';
import { MAX_TRANSACTION_AMOUNT } from '../../utils/validation';

export default function BudgetModal({
  open,
  onClose,
  mode = 'category', // 'category' | 'monthly'
  monthKey,
  initialCategory = '',
  initialLimit = '',
  existingCategories = [],
  currentSpentMap = {},
  currency = 'INR',
  onSave,
}) {
  const currencyMeta = getCurrencyMeta(currency);
  const isEdit = mode === 'category' && Boolean(initialCategory);

  const [category, setCategory] = useState('');
  const [limit, setLimit] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (mode === 'monthly') {
      setLimit(initialLimit !== undefined && initialLimit !== '' ? String(initialLimit) : '');
    } else if (initialCategory) {
      setCategory(initialCategory);
      setLimit(String(initialLimit ?? ''));
    } else {
      const available = EXPENSE_CATEGORIES.filter((c) => !existingCategories.includes(c.id));
      setCategory(available[0]?.id || EXPENSE_CATEGORIES[0].id);
      setLimit('');
    }
  }, [open, mode, initialCategory, initialLimit, existingCategories]);

  const selectableCategories = isEdit
    ? EXPENSE_CATEGORIES.filter((c) => c.id === initialCategory)
    : EXPENSE_CATEGORIES.filter((c) => !existingCategories.includes(c.id));

  const activeSpent =
    mode === 'category' ? currentSpentMap[category] || 0 : currentSpentMap.__total__ || 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    const numeric = Number(limit);
    if (!limit || Number.isNaN(numeric) || !Number.isFinite(numeric) || numeric <= 0) {
      setError('Please enter a budget limit greater than zero.');
      return;
    }
    if (numeric > MAX_TRANSACTION_AMOUNT) {
      setError('Budget limit exceeds the safe maximum.');
      return;
    }
    if (mode === 'category' && !category) {
      setError('Please choose a category.');
      return;
    }
    onSave({ category, limit: numeric });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        mode === 'monthly'
          ? 'Monthly Overall Budget'
          : isEdit
            ? `Edit ${initialCategory} Budget`
            : 'Add Category Budget'
      }
      subtitle={`Target for ${formatMonthLabel(monthKey, 'long')}`}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {mode === 'category' && (
          <div>
            <label htmlFor="budget-category" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Expense Category
            </label>
            <select
              id="budget-category"
              value={category}
              disabled={isEdit || selectableCategories.length === 0}
              onChange={(e) => {
                setCategory(e.target.value);
                setError('');
              }}
              className="input-field cursor-pointer disabled:cursor-not-allowed disabled:opacity-70"
            >
              {selectableCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            {!isEdit && selectableCategories.length === 0 && (
              <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                Every expense category already has a budget for this month.
              </p>
            )}
          </div>
        )}

        <div>
          <label htmlFor="budget-limit" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Budget Limit ({currencyMeta.symbol})
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
              {currencyMeta.symbol}
            </span>
            <input
              id="budget-limit"
              type="number"
              min="0"
              step="100"
              value={limit}
              onChange={(e) => {
                setLimit(e.target.value);
                setError('');
              }}
              placeholder="e.g. 10000"
              className="input-field tabular-nums pl-8 font-semibold"
              autoFocus
            />
          </div>
          {error && <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
        </div>

        {/* Live comparison pill */}
        <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/50">
          <span className="text-slate-500 dark:text-slate-400">
            Spent so far in {formatMonthLabel(monthKey, 'short')}
          </span>
          <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
            {formatCurrency(activeSpent, currency)}
          </span>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mode === 'category' && !isEdit && selectableCategories.length === 0}
            className="btn-primary cursor-pointer rounded-xl px-5 py-2 text-sm font-semibold"
          >
            {isEdit || mode === 'monthly' ? 'Save Budget' : 'Create Budget'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
