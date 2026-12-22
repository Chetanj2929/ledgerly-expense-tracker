import React, { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import MonthPicker from '../common/MonthPicker';
import { getMonthOverMonthComparison } from '../../utils/analytics';
import { formatCurrency, getMonthKey } from '../../utils/formatters';

function DeltaBadge({ change, invertGood = false }) {
  if (!change.hasBaseline) {
    return (
      <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
        No prior data
      </span>
    );
  }
  const isFlat = change.status === 'flat';
  const isUp = change.status === 'up';
  const isGood = isFlat ? null : invertGood ? !isUp : isUp;

  return (
    <span
      className={`tabular-nums inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
        isFlat
          ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
          : isGood
            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
            : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
      }`}
    >
      {isFlat ? (
        <Minus className="h-3 w-3" />
      ) : isUp ? (
        <ArrowUpRight className="h-3 w-3" />
      ) : (
        <ArrowDownRight className="h-3 w-3" />
      )}
      {Math.abs(change.percent).toFixed(1)}%
    </span>
  );
}

export default function MonthComparisonCard({ transactions, currency = 'INR' }) {
  const [monthKey, setMonthKey] = useState(getMonthKey(new Date()));
  const cmp = useMemo(
    () => getMonthOverMonthComparison(transactions, monthKey),
    [transactions, monthKey]
  );

  const items = [
    {
      label: 'Income',
      cur: cmp.current.income,
      prev: cmp.previous.income,
      change: cmp.incomeChange,
      invertGood: false,
      colorClass: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Expenses',
      cur: cmp.current.expenses,
      prev: cmp.previous.expenses,
      change: cmp.expenseChange,
      invertGood: true,
      colorClass: 'text-rose-600 dark:text-rose-400',
    },
    {
      label: 'Net Savings',
      cur: cmp.current.savings,
      prev: cmp.previous.savings,
      change: cmp.savingsChange,
      invertGood: false,
      colorClass: cmp.current.savings >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-rose-600 dark:text-rose-400',
    },
  ];

  return (
    <section className="fintech-card p-5 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Month-over-Month Comparison
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Comparing {cmp.monthLabel} against {cmp.prevMonthLabel}
          </p>
        </div>
        <MonthPicker monthKey={monthKey} onChange={setMonthKey} />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/35"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {item.label}
              </span>
              <DeltaBadge change={item.change} invertGood={item.invertGood} />
            </div>
            <p className={`tabular-nums mt-2.5 text-2xl font-bold tracking-tight ${item.colorClass}`}>
              {formatCurrency(item.cur, currency)}
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Prev: {formatCurrency(item.prev, currency)}</span>
              {item.change.delta !== 0 && (
                <span className="tabular-nums font-medium text-slate-700 dark:text-slate-200">
                  {item.change.delta > 0 ? '+' : ''}
                  {formatCurrency(item.change.delta, currency)}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {!cmp.hasPreviousData && (
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          No transactions were recorded in {cmp.prevMonthLabel}. Percentage deltas will appear once prior-month data exists.
        </p>
      )}
    </section>
  );
}
