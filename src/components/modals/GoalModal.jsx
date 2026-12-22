import React, { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import { GOAL_CATEGORIES, GOAL_COLORS, getCurrencyMeta } from '../../data/categories';
import { getTodayISO } from '../../utils/formatters';
import { MAX_TRANSACTION_AMOUNT, isValidISODate } from '../../utils/validation';

export default function GoalModal({
  open,
  onClose,
  goal = null,
  currency = 'INR',
  onSave,
}) {
  const currencyMeta = getCurrencyMeta(currency);
  const isEdit = Boolean(goal);

  const [form, setForm] = useState({
    name: '',
    targetAmount: '',
    currentAmount: '0',
    deadline: '',
    category: 'Emergency Fund',
    color: '#4f46e5',
    notes: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (goal) {
      setForm({
        name: goal.name || '',
        targetAmount: String(goal.targetAmount ?? ''),
        currentAmount: String(goal.currentAmount ?? 0),
        deadline: goal.deadline || '',
        category: goal.category || 'Other',
        color: goal.color || '#4f46e5',
        notes: goal.notes || '',
      });
    } else {
      const d = new Date();
      d.setMonth(d.getMonth() + 6);
      const defaultDeadline = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      setForm({
        name: '',
        targetAmount: '',
        currentAmount: '0',
        deadline: defaultDeadline,
        category: 'Emergency Fund',
        color: '#4f46e5',
        notes: '',
      });
    }
  }, [open, goal]);

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Enter a goal name.';
    const target = Number(form.targetAmount);
    const current = Number(form.currentAmount || 0);
    if (!form.targetAmount || Number.isNaN(target) || !Number.isFinite(target) || target <= 0) {
      errs.targetAmount = 'Target amount must be greater than zero.';
    } else if (target > MAX_TRANSACTION_AMOUNT) {
      errs.targetAmount = 'Target amount exceeds the safe maximum.';
    }
    if (Number.isNaN(current) || !Number.isFinite(current) || current < 0) {
      errs.currentAmount = 'Current amount cannot be negative.';
    } else if (current > MAX_TRANSACTION_AMOUNT) {
      errs.currentAmount = 'Current amount exceeds the safe maximum.';
    }
    if (!form.deadline || !isValidISODate(form.deadline)) {
      errs.deadline = 'Select a valid target deadline.';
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
      title={isEdit ? 'Edit Savings Goal' : 'Create Savings Goal'}
      subtitle="Set a clear target, deadline, and color to stay motivated."
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="goal-name" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Goal Name <span className="text-rose-500">*</span>
          </label>
          <input
            id="goal-name"
            type="text"
            value={form.name}
            onChange={(e) => {
              setForm((p) => ({ ...p, name: e.target.value }));
              if (errors.name) setErrors((p) => ({ ...p, name: '' }));
            }}
            placeholder="e.g. Emergency Fund, Europe Trip, New Laptop"
            className="input-field"
            autoFocus
          />
          {errors.name && <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.name}</p>}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="goal-target" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Target Amount ({currencyMeta.symbol}) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                {currencyMeta.symbol}
              </span>
              <input
                id="goal-target"
                type="number"
                min="0"
                step="100"
                value={form.targetAmount}
                onChange={(e) => {
                  setForm((p) => ({ ...p, targetAmount: e.target.value }));
                  if (errors.targetAmount) setErrors((p) => ({ ...p, targetAmount: '' }));
                }}
                placeholder="100000"
                className="input-field tabular-nums pl-8 font-semibold"
              />
            </div>
            {errors.targetAmount && (
              <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.targetAmount}</p>
            )}
          </div>

          <div>
            <label htmlFor="goal-current" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Current Saved ({currencyMeta.symbol})
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                {currencyMeta.symbol}
              </span>
              <input
                id="goal-current"
                type="number"
                min="0"
                step="100"
                value={form.currentAmount}
                onChange={(e) => {
                  setForm((p) => ({ ...p, currentAmount: e.target.value }));
                  if (errors.currentAmount) setErrors((p) => ({ ...p, currentAmount: '' }));
                }}
                placeholder="0"
                className="input-field tabular-nums pl-8 font-semibold"
              />
            </div>
            {errors.currentAmount && (
              <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.currentAmount}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="goal-category" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Category
            </label>
            <select
              id="goal-category"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              className="input-field cursor-pointer"
            >
              {GOAL_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="goal-deadline" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Target Deadline <span className="text-rose-500">*</span>
            </label>
            <input
              id="goal-deadline"
              type="date"
              min={isEdit ? undefined : getTodayISO()}
              value={form.deadline}
              onChange={(e) => {
                setForm((p) => ({ ...p, deadline: e.target.value }));
                if (errors.deadline) setErrors((p) => ({ ...p, deadline: '' }));
              }}
              className="input-field"
            />
            {errors.deadline && (
              <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{errors.deadline}</p>
            )}
          </div>
        </div>

        {/* Accent Color */}
        <div>
          <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Accent Color
          </span>
          <div className="flex flex-wrap gap-2.5">
            {GOAL_COLORS.map((c) => {
              const selected = form.color === c.hex;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, color: c.hex }))}
                  className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all ${
                    selected
                      ? 'border-slate-900 bg-slate-900/5 text-slate-900 ring-2 ring-indigo-500/30 dark:border-white dark:bg-white/10 dark:text-white'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="h-3 w-3 rounded-full" style={{ backgroundColor: c.hex }} />
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notes */}
        <div>
          <label htmlFor="goal-notes" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Notes <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <textarea
            id="goal-notes"
            rows={2}
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Where are you keeping these funds or any milestone notes?"
            className="input-field resize-none"
          />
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
            className="btn-primary cursor-pointer rounded-xl px-5 py-2 text-sm font-semibold"
          >
            {isEdit ? 'Save Changes' : 'Create Goal'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
