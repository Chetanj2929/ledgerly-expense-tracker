import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import Modal from '../common/Modal';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  getCurrencyMeta,
} from '../../data/categories';
import { formatCurrency, formatDate, getTodayISO } from '../../utils/formatters';
import { MAX_TRANSACTION_AMOUNT, findDuplicateMatches, isValidISODate } from '../../utils/validation';

export default function TransactionModal() {
  const {
    transactions,
    transactionModalState,
    closeTransactionModal,
    addTransaction,
    updateTransaction,
    settings,
  } = useApp();
  const toast = useToast();

  const { open, transaction, defaultType } = transactionModalState;
  const isEditing = Boolean(transaction);
  const currencyMeta = getCurrencyMeta(settings.currency);

  const [form, setForm] = useState({
    title: '',
    amount: '',
    type: 'expense',
    category: 'Food & Dining',
    date: getTodayISO(),
    paymentMethod: 'UPI',
    notes: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (transaction) {
      setForm({
        title: transaction.title || '',
        amount: String(transaction.amount ?? ''),
        type: transaction.type || 'expense',
        category: transaction.category || (transaction.type === 'income' ? 'Salary' : 'Food & Dining'),
        date: transaction.date || getTodayISO(),
        paymentMethod: transaction.paymentMethod || 'UPI',
        notes: transaction.notes || '',
      });
    } else {
      const nextType = defaultType || 'expense';
      setForm({
        title: '',
        amount: '',
        type: nextType,
        category: nextType === 'income' ? INCOME_CATEGORIES[0].id : 'Food & Dining',
        date: getTodayISO(),
        paymentMethod: nextType === 'income' ? 'Bank Transfer' : 'UPI',
        notes: '',
      });
    }
  }, [open, transaction, defaultType]);

  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType) => {
    const nextList = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const stillValid = nextList.some((c) => c.id === form.category);
    setForm((prev) => ({
      ...prev,
      type: nextType,
      category: stillValid ? prev.category : nextList[0].id,
    }));
  };

  const validate = () => {
    const errs = {};
    if (!form.title.trim()) {
      errs.title = 'Please enter a transaction title.';
    } else if (form.title.trim().length < 2) {
      errs.title = 'Title must be at least 2 characters.';
    }

    const numericAmount = Number(form.amount);
    if (!form.amount || Number.isNaN(numericAmount) || !Number.isFinite(numericAmount)) {
      errs.amount = 'Enter a valid amount.';
    } else if (numericAmount <= 0) {
      errs.amount = 'Amount must be greater than zero.';
    } else if (numericAmount > MAX_TRANSACTION_AMOUNT) {
      errs.amount = 'Amount exceeds the safe maximum limit.';
    }

    if (!form.category) errs.category = 'Select a category.';
    if (!form.date || !isValidISODate(form.date)) errs.date = 'Choose a valid date.';
    if (!form.paymentMethod) errs.paymentMethod = 'Select a payment method.';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Live duplicate detection warning (non-blocking — lets user decide)
  const duplicateMatches = useMemo(
    () =>
      open
        ? findDuplicateMatches(
            {
              title: form.title,
              amount: form.amount,
              type: form.type,
              category: form.category,
              date: form.date,
            },
            transactions,
            transaction?.id || null
          )
        : [],
    [open, form.title, form.amount, form.type, form.category, form.date, transactions, transaction?.id]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    if (isEditing) {
      updateTransaction(transaction.id, form);
      toast.success(`Updated "${form.title.trim()}" (${formatCurrency(form.amount, settings.currency)}).`, 'Transaction updated');
    } else {
      addTransaction(form);
      toast.success(`Added "${form.title.trim()}" (${formatCurrency(form.amount, settings.currency)}).`, form.type === 'income' ? 'Income recorded' : 'Expense recorded');
    }
    closeTransactionModal();
  };

  return (
    <Modal
      open={open}
      onClose={closeTransactionModal}
      title={isEditing ? 'Edit Transaction' : 'New Transaction'}
      subtitle={
        isEditing
          ? 'Update the details below and save your changes.'
          : 'Record an income or expense entry to update charts instantly.'
      }
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Type segmented toggle */}
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => handleTypeChange('expense')}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-all ${
              form.type === 'expense'
                ? 'bg-white text-rose-600 shadow-xs dark:bg-slate-900 dark:text-rose-400'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <ArrowUpRight className="h-4 w-4" />
            Expense
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('income')}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-all ${
              form.type === 'income'
                ? 'bg-white text-emerald-600 shadow-xs dark:bg-slate-900 dark:text-emerald-400'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <ArrowDownLeft className="h-4 w-4" />
            Income
          </button>
        </div>

        {/* Title */}
        <div>
          <label htmlFor="txn-title" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Title <span className="text-rose-500">*</span>
          </label>
          <input
            id="txn-title"
            type="text"
            value={form.title}
            onChange={(e) => {
              setForm((p) => ({ ...p, title: e.target.value }));
              if (errors.title) setErrors((p) => ({ ...p, title: '' }));
            }}
            placeholder={form.type === 'income' ? 'e.g. Monthly Salary, Freelance Invoice' : 'e.g. BigBasket Groceries, Uber Ride'}
            className={`input-field ${errors.title ? '!border-rose-400 focus:!ring-rose-500/20' : ''}`}
            autoFocus
          />
          {errors.title && <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.title}</p>}
        </div>

        {/* Amount & Date */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="txn-amount" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Amount ({currencyMeta.symbol}) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                {currencyMeta.symbol}
              </span>
              <input
                id="txn-amount"
                type="number"
                step="0.01"
                min="0"
                value={form.amount}
                onChange={(e) => {
                  setForm((p) => ({ ...p, amount: e.target.value }));
                  if (errors.amount) setErrors((p) => ({ ...p, amount: '' }));
                }}
                placeholder="0.00"
                className={`input-field tabular-nums pl-8 font-semibold ${errors.amount ? '!border-rose-400' : ''}`}
              />
            </div>
            {errors.amount && <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.amount}</p>}
          </div>

          <div>
            <label htmlFor="txn-date" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Date <span className="text-rose-500">*</span>
            </label>
            <input
              id="txn-date"
              type="date"
              value={form.date}
              onChange={(e) => {
                setForm((p) => ({ ...p, date: e.target.value }));
                if (errors.date) setErrors((p) => ({ ...p, date: '' }));
              }}
              className={`input-field ${errors.date ? '!border-rose-400' : ''}`}
            />
            {errors.date && <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.date}</p>}
          </div>
        </div>

        {/* Category & Payment Method */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="txn-category" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Category <span className="text-rose-500">*</span>
            </label>
            <select
              id="txn-category"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              className="input-field cursor-pointer"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="txn-payment" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Payment Method <span className="text-rose-500">*</span>
            </label>
            <select
              id="txn-payment"
              value={form.paymentMethod}
              onChange={(e) => setForm((p) => ({ ...p, paymentMethod: e.target.value }))}
              className="input-field cursor-pointer"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm} value={pm}>
                  {pm}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Notes */}
        <div>
          <label htmlFor="txn-notes" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Notes <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <textarea
            id="txn-notes"
            rows={2}
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Add context, vendor details, or invoice reference..."
            className="input-field resize-none"
          />
        </div>

        {/* Duplicate warning */}
        {duplicateMatches.length > 0 && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <p className="leading-relaxed">
              <strong className="font-semibold">Possible duplicate detected:</strong>{' '}
              Matches {duplicateMatches.length} existing record{duplicateMatches.length > 1 ? 's' : ''} (
              &ldquo;{duplicateMatches[0].title}&rdquo; on {formatDate(duplicateMatches[0].date, 'short')} for{' '}
              {formatCurrency(duplicateMatches[0].amount, settings.currency)}). You can still save if intentional.
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={closeTransactionModal}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-primary cursor-pointer rounded-xl px-5 py-2 text-sm font-semibold"
          >
            {isEditing ? 'Save Changes' : `Add ${form.type === 'income' ? 'Income' : 'Expense'}`}
          </button>
        </div>
      </form>
    </Modal>
  );
}
