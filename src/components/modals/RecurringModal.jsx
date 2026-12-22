import React, { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Repeat } from 'lucide-react';
import Modal from '../common/Modal';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  getCurrencyMeta,
} from '../../data/categories';
import { getTodayISO } from '../../utils/formatters';
import { FREQUENCIES } from '../../utils/recurring';
import { MAX_TRANSACTION_AMOUNT, isValidISODate } from '../../utils/validation';

export default function RecurringModal({
  open,
  onClose,
  rule = null,
  currency = 'INR',
  onSave,
}) {
  const currencyMeta = getCurrencyMeta(currency);
  const isEdit = Boolean(rule);

  const [form, setForm] = useState({
    title: '',
    amount: '',
    type: 'expense',
    category: 'Housing',
    paymentMethod: 'Bank Transfer',
    frequency: 'monthly',
    startDate: getTodayISO(),
    endDate: '',
    notes: '',
    active: true,
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (rule) {
      setForm({
        title: rule.title || '',
        amount: String(rule.amount ?? ''),
        type: rule.type || 'expense',
        category: rule.category || (rule.type === 'income' ? 'Salary' : 'Housing'),
        paymentMethod: rule.paymentMethod || 'Bank Transfer',
        frequency: rule.frequency || 'monthly',
        startDate: rule.startDate || getTodayISO(),
        endDate: rule.endDate || '',
        notes: rule.notes || '',
        active: rule.active !== false,
      });
    } else {
      setForm({
        title: '',
        amount: '',
        type: 'expense',
        category: 'Bills & Utilities',
        paymentMethod: 'Bank Transfer',
        frequency: 'monthly',
        startDate: getTodayISO(),
        endDate: '',
        notes: '',
        active: true,
      });
    }
  }, [open, rule]);

  const categories = form.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType) => {
    const list = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const stillValid = list.some((c) => c.id === form.category);
    setForm((p) => ({
      ...p,
      type: nextType,
      category: stillValid ? p.category : list[0].id,
    }));
  };

  const validate = () => {
    const errs = {};
    if (!form.title.trim() || form.title.trim().length < 2) {
      errs.title = 'Enter a title (at least 2 characters).';
    }
    const amt = Number(form.amount);
    if (!form.amount || Number.isNaN(amt) || !Number.isFinite(amt) || amt <= 0) {
      errs.amount = 'Enter a valid positive amount.';
    } else if (amt > MAX_TRANSACTION_AMOUNT) {
      errs.amount = 'Amount exceeds the safe maximum limit.';
    }
    if (!form.startDate || !isValidISODate(form.startDate)) {
      errs.startDate = 'Select a valid start date.';
    }
    if (form.endDate) {
      if (!isValidISODate(form.endDate)) {
        errs.endDate = 'Select a valid end date.';
      } else if (form.startDate && form.endDate < form.startDate) {
        errs.endDate = 'End date cannot be before start date.';
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSave(form);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Recurring Rule' : 'New Recurring Transaction'}
      subtitle="Automatically records due entries inside your browser when Ledgerly opens."
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => handleTypeChange('expense')}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-all ${
              form.type === 'expense'
                ? 'bg-white text-rose-600 shadow-xs dark:bg-slate-900 dark:text-rose-400'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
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
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            <ArrowDownLeft className="h-4 w-4" />
            Income
          </button>
        </div>

        <div>
          <label htmlFor="rec-title" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Title <span className="text-rose-500">*</span>
          </label>
          <input
            id="rec-title"
            type="text"
            value={form.title}
            onChange={(e) => {
              setForm((p) => ({ ...p, title: e.target.value }));
              if (errors.title) setErrors((p) => ({ ...p, title: '' }));
            }}
            placeholder="e.g. Monthly Rent, SIP Investment, Netflix"
            className="input-field"
            autoFocus
          />
          {errors.title && <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.title}</p>}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="rec-amount" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Amount ({currencyMeta.symbol}) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                {currencyMeta.symbol}
              </span>
              <input
                id="rec-amount"
                type="number"
                step="0.01"
                min="0"
                value={form.amount}
                onChange={(e) => {
                  setForm((p) => ({ ...p, amount: e.target.value }));
                  if (errors.amount) setErrors((p) => ({ ...p, amount: '' }));
                }}
                placeholder="0.00"
                className="input-field tabular-nums pl-8 font-semibold"
              />
            </div>
            {errors.amount && <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.amount}</p>}
          </div>

          <div>
            <label htmlFor="rec-freq" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Frequency
            </label>
            <select
              id="rec-freq"
              value={form.frequency}
              onChange={(e) => setForm((p) => ({ ...p, frequency: e.target.value }))}
              className="input-field cursor-pointer"
            >
              {FREQUENCIES.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="rec-category" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Category
            </label>
            <select
              id="rec-category"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              className="input-field cursor-pointer"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rec-method" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Payment Method
            </label>
            <select
              id="rec-method"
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="rec-start" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Start Date <span className="text-rose-500">*</span>
            </label>
            <input
              id="rec-start"
              type="date"
              value={form.startDate}
              onChange={(e) => {
                setForm((p) => ({ ...p, startDate: e.target.value }));
                if (errors.startDate) setErrors((p) => ({ ...p, startDate: '' }));
              }}
              className="input-field"
            />
            {errors.startDate && (
              <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.startDate}</p>
            )}
          </div>

          <div>
            <label htmlFor="rec-end" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              End Date <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="rec-end"
              type="date"
              value={form.endDate}
              onChange={(e) => {
                setForm((p) => ({ ...p, endDate: e.target.value }));
                if (errors.endDate) setErrors((p) => ({ ...p, endDate: '' }));
              }}
              className="input-field"
            />
            {errors.endDate && (
              <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.endDate}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="rec-notes" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Notes <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <textarea
            id="rec-notes"
            rows={2}
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Auto-debit reference, vendor details..."
            className="input-field resize-none"
          />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Repeat className="h-4 w-4 text-indigo-500" />
            <span>Duplicate occurrences are prevented automatically.</span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
          >
            Cancel
          </button>
          <button type="submit" className="btn-primary cursor-pointer rounded-xl px-5 py-2 text-sm font-semibold">
            {isEdit ? 'Save Rule' : 'Create Rule'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
