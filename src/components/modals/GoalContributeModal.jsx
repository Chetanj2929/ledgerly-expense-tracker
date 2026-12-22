import React, { useEffect, useState } from 'react';
import { MinusCircle, PlusCircle } from 'lucide-react';
import Modal from '../common/Modal';
import { getCurrencyMeta } from '../../data/categories';
import { formatCurrency } from '../../utils/formatters';

export default function GoalContributeModal({
  open,
  onClose,
  goal,
  currency = 'INR',
  onSubmit,
}) {
  const currencyMeta = getCurrencyMeta(currency);
  const [mode, setMode] = useState('add');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setMode('add');
    setAmount('');
    setError('');
  }, [open, goal]);

  if (!goal) return null;

  const remaining = Math.max(0, Number(goal.targetAmount) - Number(goal.currentAmount));
  const quickPresets =
    currency === 'INR'
      ? [1000, 5000, 10000, 25000]
      : [50, 100, 250, 500];

  const handleSubmit = (e) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!amount || Number.isNaN(numeric) || numeric <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    if (mode === 'withdraw' && numeric > Number(goal.currentAmount)) {
      setError('Cannot withdraw more than the current saved amount.');
      return;
    }
    onSubmit(mode === 'add' ? numeric : -numeric);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={goal.name}
      subtitle={`Currently ${formatCurrency(goal.currentAmount, currency)} of ${formatCurrency(goal.targetAmount, currency)}`}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => {
              setMode('add');
              setError('');
            }}
            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-all ${
              mode === 'add'
                ? 'bg-white text-emerald-600 shadow-xs dark:bg-slate-900 dark:text-emerald-400'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            <PlusCircle className="h-4 w-4" />
            Add Funds
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('withdraw');
              setError('');
            }}
            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition-all ${
              mode === 'withdraw'
                ? 'bg-white text-rose-600 shadow-xs dark:bg-slate-900 dark:text-rose-400'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            <MinusCircle className="h-4 w-4" />
            Withdraw
          </button>
        </div>

        <div>
          <label htmlFor="goal-fund-amt" className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Amount ({currencyMeta.symbol})
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
              {currencyMeta.symbol}
            </span>
            <input
              id="goal-fund-amt"
              type="number"
              min="0"
              step="100"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setError('');
              }}
              placeholder="0"
              className="input-field tabular-nums pl-8 font-semibold"
              autoFocus
            />
          </div>
          {error && <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
        </div>

        <div className="flex flex-wrap gap-2">
          {quickPresets.map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => {
                setAmount(String(val));
                setError('');
              }}
              className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15"
            >
              +{formatCurrency(val, currency)}
            </button>
          ))}
          {mode === 'add' && remaining > 0 && (
            <button
              type="button"
              onClick={() => {
                setAmount(String(remaining));
                setError('');
              }}
              className="cursor-pointer rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
            >
              Complete Goal ({formatCurrency(remaining, currency)})
            </button>
          )}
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
            {mode === 'add' ? 'Deposit Funds' : 'Withdraw Funds'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
