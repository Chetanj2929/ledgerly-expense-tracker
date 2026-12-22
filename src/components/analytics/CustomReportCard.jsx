import React, { useMemo, useState } from 'react';
import { Download, FileBarChart2 } from 'lucide-react';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../../data/categories';
import CategoryIcon from '../common/CategoryIcon';
import EmptyState from '../common/EmptyState';
import { useToast } from '../../context/ToastContext';
import { buildCustomDateReport } from '../../utils/analytics';
import { exportTransactionsToCsv, formatCurrency, formatDate, getTodayISO } from '../../utils/formatters';

function getFirstOfMonthISO() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
}

export default function CustomReportCard({ transactions, currency = 'INR' }) {
  const toast = useToast();
  const [startDate, setStartDate] = useState(getFirstOfMonthISO());
  const [endDate, setEndDate] = useState(getTodayISO());
  const [type, setType] = useState('all');
  const [category, setCategory] = useState('all');

  const isInvalidRange = Boolean(startDate && endDate && endDate < startDate);

  const report = useMemo(
    () =>
      isInvalidRange
        ? null
        : buildCustomDateReport(transactions, { startDate, endDate, type, category }),
    [transactions, startDate, endDate, type, category, isInvalidRange]
  );

  const breakdownToDisplay =
    type === 'income' ? report?.incomeBreakdown || [] : report?.expenseBreakdown || [];

  const handleExport = () => {
    if (!report || report.count === 0) {
      toast.warning('No transactions match this report range.');
      return;
    }
    exportTransactionsToCsv(
      report.transactions,
      currency,
      `ledgerly-report-${startDate || 'start'}-to-${endDate || 'end'}`
    );
    toast.success(`Exported ${report.count} report rows to CSV.`, 'Report exported');
  };

  return (
    <section className="fintech-card p-5 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
            <FileBarChart2 className="h-[18px] w-[18px]" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Custom Date-Range Report
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Filter any exact window and export a clean CSV statement
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={!report || report.count === 0}
          className="btn-primary inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Export Report CSV
        </button>
      </div>

      {/* Controls */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Start Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="input-field !py-2 !text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            End Date
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="input-field !py-2 !text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Transaction Type
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="input-field cursor-pointer !py-2 !text-xs"
          >
            <option value="all">All Types</option>
            <option value="income">Income Only</option>
            <option value="expense">Expense Only</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="input-field cursor-pointer !py-2 !text-xs"
          >
            <option value="all">All Categories</option>
            <optgroup label="Expense">
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Income">
              {INCOME_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
      </div>

      {isInvalidRange ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          End date must be on or after the start date.
        </p>
      ) : !report || report.count === 0 ? (
        <EmptyState
          icon={FileBarChart2}
          title="No transactions in selected range"
          description="Try widening the start or end dates or clearing the category filter."
          compact
        />
      ) : (
        <div className="space-y-5">
          {/* Summary Totals */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/35">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Records</p>
              <p className="tabular-nums mt-1 text-lg font-bold text-slate-900 dark:text-white">
                {report.count}{' '}
                <span className="text-xs font-normal text-slate-400">({report.daySpan}d)</span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/35">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600/80 dark:text-emerald-400/80">
                Total Income
              </p>
              <p className="tabular-nums mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400">
                +{formatCurrency(report.income, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/35">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-600/80 dark:text-rose-400/80">
                Total Expenses
              </p>
              <p className="tabular-nums mt-1 text-lg font-bold text-rose-600 dark:text-rose-400">
                -{formatCurrency(report.expenses, currency)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/35">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600/80 dark:text-indigo-400/80">
                Net Savings
              </p>
              <p className={`tabular-nums mt-1 text-lg font-bold ${report.netSavings >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-400'}`}>
                {report.netSavings >= 0 ? '+' : ''}
                {formatCurrency(report.netSavings, currency)}
              </p>
            </div>
          </div>

          {/* Breakdown & Recent Report Entries */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-2.5 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {type === 'income' ? 'Income Breakdown' : 'Expense Breakdown'}
              </p>
              {breakdownToDisplay.length > 0 ? (
                <div className="space-y-2">
                  {breakdownToDisplay.slice(0, 6).map((cat) => (
                    <div key={cat.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                          {cat.name}
                        </span>
                        <span className="tabular-nums shrink-0 text-slate-500 dark:text-slate-400">
                          {formatCurrency(cat.value, currency)} ({cat.percent.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.max(2, cat.percent)}%`, backgroundColor: cat.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No entries for this breakdown.</p>
              )}
            </div>

            <div className="lg:col-span-7">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Transaction Summary ({report.count > 6 ? 'Latest 6 shown · Export CSV for all' : `All ${report.count} rows`})
              </p>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                {report.transactions.slice(0, 6).map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <CategoryIcon category={t.category} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-800 dark:text-slate-100">
                          {t.title}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {formatDate(t.date, 'short')} · {t.category}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`tabular-nums shrink-0 font-semibold ${
                        t.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {t.type === 'income' ? '+' : '-'}
                      {formatCurrency(t.amount, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
