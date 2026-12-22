import React from 'react';
import { formatCurrency } from '../../utils/formatters';

export default function ChartTooltip({ active, payload, label, currency = 'INR', formatter }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="min-w-[160px] rounded-xl border border-slate-200/90 bg-white/95 p-3 shadow-xl shadow-slate-900/8 backdrop-blur-md dark:border-slate-700/90 dark:bg-slate-900/95">
      {label && (
        <p className="mb-2 border-b border-slate-100 pb-1.5 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:text-slate-200">
          {label}
        </p>
      )}
      <div className="space-y-1.5">
        {payload.map((entry, idx) => (
          <div key={`${entry.dataKey}-${idx}`} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || entry.payload?.color || '#6366f1' }}
              />
              {entry.name}
            </span>
            <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              {formatter ? formatter(entry.value, entry) : formatCurrency(entry.value, currency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
