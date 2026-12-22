import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthLabel, getMonthKey, shiftMonthKey } from '../../utils/formatters';

export default function MonthPicker({ monthKey, onChange, disableFuture = false }) {
  const currentKey = getMonthKey(new Date());
  const isAtCurrent = monthKey >= currentKey;

  return (
    <div className="inline-flex items-center rounded-xl border border-slate-200/90 bg-white p-1 shadow-xs dark:border-slate-700/80 dark:bg-[#111827]">
      <button
        type="button"
        onClick={() => onChange(shiftMonthKey(monthKey, -1))}
        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        aria-label="Previous month"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <span className="min-w-[126px] select-none px-2.5 text-center text-sm font-semibold text-slate-800 dark:text-slate-100">
        {formatMonthLabel(monthKey, 'long')}
      </span>
      <button
        type="button"
        onClick={() => onChange(shiftMonthKey(monthKey, 1))}
        disabled={disableFuture && isAtCurrent}
        className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        aria-label="Next month"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
