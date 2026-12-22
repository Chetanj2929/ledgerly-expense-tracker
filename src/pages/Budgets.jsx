import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Copy,
  Pencil,
  PieChart as PieChartIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import MonthPicker from '../components/common/MonthPicker';
import ProgressBar from '../components/common/ProgressBar';
import CategoryIcon from '../components/common/CategoryIcon';
import EmptyState from '../components/common/EmptyState';
import ConfirmDialog from '../components/common/ConfirmDialog';
import BudgetModal from '../components/modals/BudgetModal';
import { getBudgetSnapshot } from '../utils/analytics';
import { formatCurrency, formatMonthLabel, getMonthKey, shiftMonthKey } from '../utils/formatters';

export default function Budgets() {
  const {
    transactions,
    budgets,
    settings,
    setMonthlyBudgetLimit,
    upsertCategoryBudget,
    deleteCategoryBudget,
    copyBudgetsFromMonth,
  } = useApp();
  const toast = useToast();

  const [selectedMonth, setSelectedMonth] = useState(getMonthKey(new Date()));
  const [modalState, setModalState] = useState({
    open: false,
    mode: 'category',
    category: '',
    limit: '',
  });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const snapshot = useMemo(
    () => getBudgetSnapshot(budgets, transactions, selectedMonth),
    [budgets, transactions, selectedMonth]
  );

  const currentSpentMap = useMemo(() => {
    const map = { __total__: snapshot.totalSpent };
    snapshot.categoryItems.forEach((item) => {
      map[item.category] = item.spent;
    });
    snapshot.unbudgetedCategories.forEach((item) => {
      map[item.category] = item.spent;
    });
    return map;
  }, [snapshot]);

  const existingCategories = useMemo(
    () => snapshot.categoryItems.map((i) => i.category),
    [snapshot.categoryItems]
  );

  const prevMonthKey = shiftMonthKey(selectedMonth, -1);

  const handleSaveBudget = ({ category, limit }) => {
    if (modalState.mode === 'monthly') {
      setMonthlyBudgetLimit(selectedMonth, limit);
      toast.success(
        `Monthly budget set to ${formatCurrency(limit, settings.currency)} for ${formatMonthLabel(selectedMonth, 'long')}.`,
        'Monthly budget saved'
      );
    } else {
      upsertCategoryBudget(selectedMonth, category, limit);
      toast.success(
        `${category} budget set to ${formatCurrency(limit, settings.currency)}.`,
        'Category budget saved'
      );
    }
  };

  const handleCopyPrevious = () => {
    copyBudgetsFromMonth(prevMonthKey, selectedMonth);
    toast.success(
      `Copied budget limits from ${formatMonthLabel(prevMonthKey, 'long')}.`,
      'Budgets copied'
    );
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteCategoryBudget(selectedMonth, deleteTarget);
    toast.success(`Removed budget for ${deleteTarget}.`, 'Budget deleted');
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Header controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Budget Planner
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Manage monthly spending caps and get instant overspending alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <MonthPicker monthKey={selectedMonth} onChange={setSelectedMonth} />
          <button
            type="button"
            onClick={handleCopyPrevious}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            title={`Copy limits from ${formatMonthLabel(prevMonthKey, 'long')}`}
          >
            <Copy className="h-3.5 w-3.5" />
            Copy Prev Month
          </button>
          <button
            type="button"
            onClick={() => setModalState({ open: true, mode: 'category', category: '', limit: '' })}
            className="btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold sm:text-sm"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            Add Category Budget
          </button>
        </div>
      </div>

      {/* Overall Monthly Budget Hero Card */}
      <section className="fintech-card p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Overall Monthly Budget · {formatMonthLabel(selectedMonth, 'long')}
              </span>
              {snapshot.monthlyLimit > 0 && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    snapshot.overallStatus === 'over'
                      ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                      : snapshot.overallStatus === 'warning'
                        ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                        : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                  }`}
                >
                  {snapshot.overallStatus === 'over'
                    ? 'Over Budget'
                    : snapshot.overallStatus === 'warning'
                      ? 'Approaching Limit'
                      : 'On Track'}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span className="tabular-nums text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {formatCurrency(snapshot.totalSpent, settings.currency)}
              </span>
              <span className="tabular-nums text-sm text-slate-500 dark:text-slate-400">
                spent of {formatCurrency(snapshot.monthlyLimit, settings.currency)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {snapshot.overallRemaining >= 0 ? 'Remaining' : 'Overspent'}
              </p>
              <p
                className={`tabular-nums mt-0.5 text-lg font-bold ${
                  snapshot.overallRemaining >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {formatCurrency(Math.abs(snapshot.overallRemaining), settings.currency)}
              </p>
            </div>
            <div className="h-9 w-px bg-slate-200 dark:bg-slate-800" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Allocated
              </p>
              <p className="tabular-nums mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
                {formatCurrency(snapshot.allocatedTotal, settings.currency)}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setModalState({
                  open: true,
                  mode: 'monthly',
                  category: '',
                  limit: snapshot.monthlyLimit || '',
                })
              }
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500/40"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Limit
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-2">
          <ProgressBar
            value={snapshot.overallPercent}
            status={snapshot.monthlyLimit > 0 ? snapshot.overallStatus : undefined}
            height="h-3"
          />
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums font-medium">
              {snapshot.monthlyLimit > 0 ? `${snapshot.overallPercent.toFixed(1)}% utilized` : 'No overall monthly cap set yet'}
            </span>
            <span>
              {snapshot.categoryItems.length} budgeted categor{snapshot.categoryItems.length === 1 ? 'y' : 'ies'}
            </span>
          </div>
        </div>
      </section>

      {/* Overspending & Warning Alerts */}
      {snapshot.alerts.length > 0 && (
        <section className="space-y-2.5" aria-label="Budget alerts">
          {snapshot.alerts.map((alert) => {
            const isOver = alert.status === 'over';
            return (
              <div
                key={alert.category}
                className={`flex flex-col gap-2 rounded-2xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
                  isOver
                    ? 'border-rose-200 bg-rose-50/80 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
                    : 'border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200'
                }`}
              >
                <div className="flex items-start gap-3 sm:items-center">
                  {isOver ? (
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400 sm:mt-0" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 sm:mt-0" />
                  )}
                  <p className="text-sm font-medium">
                    <span className="font-bold">{alert.category}</span>{' '}
                    {isOver ? (
                      <>
                        has exceeded its budget by{' '}
                        <span className="tabular-nums font-bold">
                          {formatCurrency(Math.abs(alert.remaining), settings.currency)}
                        </span>{' '}
                        ({alert.percent.toFixed(0)}% used).
                      </>
                    ) : (
                      <>
                        is at{' '}
                        <span className="tabular-nums font-bold">{alert.percent.toFixed(0)}%</span>{' '}
                        of its limit — only{' '}
                        <span className="tabular-nums font-bold">
                          {formatCurrency(alert.remaining, settings.currency)}
                        </span>{' '}
                        remaining.
                      </>
                    )}
                  </p>
                </div>
                <Link
                  to={`/transactions?category=${encodeURIComponent(alert.category)}&type=expense`}
                  className={`inline-flex shrink-0 items-center gap-1 text-xs font-semibold underline-offset-2 hover:underline ${
                    isOver ? 'text-rose-700 dark:text-rose-300' : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  Inspect transactions <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            );
          })}
        </section>
      )}

      {/* Category Budgets Grid */}
      {snapshot.categoryItems.length > 0 ? (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {snapshot.categoryItems.map((item) => {
            const isOver = item.status === 'over';
            const isWarn = item.status === 'warning';
            return (
              <div
                key={item.category}
                className={`fintech-card fintech-card-hover flex flex-col justify-between p-5 ${
                  isOver ? 'border-rose-200/90 dark:border-rose-500/35' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <CategoryIcon category={item.category} size="lg" />
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {item.category}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {item.count} transaction{item.count === 1 ? '' : 's'}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setModalState({
                            open: true,
                            mode: 'category',
                            category: item.category,
                            limit: item.limit,
                          })
                        }
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-400"
                        aria-label={`Edit ${item.category} budget`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item.category)}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                        aria-label={`Delete ${item.category} budget`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-5 flex items-baseline justify-between gap-2">
                    <p className="tabular-nums text-xl font-bold text-slate-900 dark:text-white">
                      {formatCurrency(item.spent, settings.currency)}
                    </p>
                    <p className="tabular-nums text-xs font-medium text-slate-500 dark:text-slate-400">
                      of {formatCurrency(item.limit, settings.currency)}
                    </p>
                  </div>

                  <ProgressBar value={item.percent} status={item.status} height="h-2.5" className="mt-2.5" />
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800/80">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      isOver
                        ? 'text-rose-600 dark:text-rose-400'
                        : isWarn
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {isOver ? (
                      <AlertCircle className="h-3.5 w-3.5" />
                    ) : isWarn ? (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    {isOver
                      ? `Over by ${formatCurrency(Math.abs(item.remaining), settings.currency)}`
                      : `${formatCurrency(item.remaining, settings.currency)} left`}
                  </span>

                  <Link
                    to={`/transactions?category=${encodeURIComponent(item.category)}&type=expense`}
                    className="tabular-nums font-semibold text-indigo-600 transition-colors hover:text-indigo-700 dark:text-indigo-400"
                  >
                    {item.percent.toFixed(0)}% →
                  </Link>
                </div>
              </div>
            );
          })}
        </section>
      ) : (
        <section className="fintech-card">
          <EmptyState
            icon={PieChartIcon}
            title="No category budgets yet"
            description="Create category-wise limits to track spending progress and receive overspending warnings."
            actionLabel="Add Category Budget"
            onAction={() =>
              setModalState({ open: true, mode: 'category', category: '', limit: '' })
            }
          />
        </section>
      )}

      {/* Unbudgeted Spending */}
      {snapshot.unbudgetedCategories.length > 0 && (
        <section className="fintech-card p-5 sm:p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Unbudgeted Spending
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Categories with expenses in {formatMonthLabel(selectedMonth, 'long')} that don&apos;t have a limit yet
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {snapshot.unbudgetedCategories.map((item) => (
              <div
                key={item.category}
                className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-700 dark:bg-slate-800/35"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <CategoryIcon category={item.category} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                      {item.category}
                    </p>
                    <p className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      {formatCurrency(item.spent, settings.currency)} spent
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setModalState({
                      open: true,
                      mode: 'category',
                      category: item.category,
                      limit: Math.ceil(item.spent / 500) * 500,
                    })
                  }
                  className="cursor-pointer rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-50 dark:border-indigo-500/30 dark:bg-slate-900 dark:text-indigo-400"
                >
                  + Set Limit
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <BudgetModal
        open={modalState.open}
        onClose={() => setModalState((p) => ({ ...p, open: false }))}
        mode={modalState.mode}
        monthKey={selectedMonth}
        initialCategory={modalState.category}
        initialLimit={modalState.limit}
        existingCategories={existingCategories}
        currentSpentMap={currentSpentMap}
        currency={settings.currency}
        onSave={handleSaveBudget}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Remove Category Budget"
        description={`Are you sure you want to remove the budget limit for ${deleteTarget} in ${formatMonthLabel(selectedMonth, 'long')}? Transactions will not be deleted.`}
        confirmLabel="Remove"
      />
    </div>
  );
}
