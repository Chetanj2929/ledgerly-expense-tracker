import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import CategoryIcon from '../common/CategoryIcon';
import EmptyState from '../common/EmptyState';
import ConfirmDialog from '../common/ConfirmDialog';
import RecurringModal from '../modals/RecurringModal';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { roundMoney, sumMoney } from '../../utils/validation';

function monthlyEquivalent(rule) {
  const amt = Number(rule.amount || 0);
  if (rule.frequency === 'daily') return roundMoney(amt * 30);
  if (rule.frequency === 'weekly') return roundMoney((amt * 52) / 12);
  return amt;
}

export default function RecurringSection() {
  const {
    recurringRules,
    settings,
    addRecurringRule,
    updateRecurringRule,
    toggleRecurringRule,
    deleteRecurringRule,
    runRecurringNow,
  } = useApp();
  const toast = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const stats = useMemo(() => {
    const active = recurringRules.filter((r) => r.active !== false);
    const estMonthlyIncome = sumMoney(
      active.filter((r) => r.type === 'income'),
      monthlyEquivalent
    );
    const estMonthlyExpense = sumMoney(
      active.filter((r) => r.type === 'expense'),
      monthlyEquivalent
    );
    return {
      total: recurringRules.length,
      activeCount: active.length,
      pausedCount: recurringRules.length - active.length,
      estMonthlyIncome,
      estMonthlyExpense,
    };
  }, [recurringRules]);

  const handleSave = (form) => {
    if (editingRule) {
      updateRecurringRule(editingRule.id, form);
      toast.success(`Updated recurring rule "${form.title.trim()}".`, 'Rule updated');
    } else {
      const res = addRecurringRule(form);
      if (res.generatedCount > 0) {
        toast.success(
          `Created "${form.title.trim()}" and recorded ${res.generatedCount} due occurrence${res.generatedCount > 1 ? 's' : ''}.`,
          'Recurring rule added'
        );
      } else {
        toast.success(`Scheduled "${form.title.trim()}" (${form.frequency}).`, 'Recurring rule added');
      }
    }
  };

  const handleCheckDue = () => {
    const count = runRecurringNow();
    if (count > 0) {
      toast.success(`Generated ${count} due recurring transaction${count > 1 ? 's' : ''}.`, 'Recurring processed');
    } else {
      toast.info('No recurring transactions are due today.', 'Up to date');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Summary */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Recurring Schedules
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Processed locally when Ledgerly opens — each occurrence is keyed uniquely to prevent duplicates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCheckDue}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Process Due
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingRule(null);
              setModalOpen(true);
            }}
            className="btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
            New Recurring Rule
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="fintech-card px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Active Rules</p>
          <p className="tabular-nums mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {stats.activeCount}
            <span className="ml-1.5 text-xs font-normal text-slate-400">/ {stats.total}</span>
          </p>
        </div>
        <div className="fintech-card px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Paused Rules</p>
          <p className="tabular-nums mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {stats.pausedCount}
          </p>
        </div>
        <div className="fintech-card px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600/80 dark:text-emerald-400/80">
            Est. Monthly Income
          </p>
          <p className="tabular-nums mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
            +{formatCurrency(stats.estMonthlyIncome, settings.currency)}
          </p>
        </div>
        <div className="fintech-card px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-600/80 dark:text-rose-400/80">
            Est. Monthly Bills
          </p>
          <p className="tabular-nums mt-1 text-xl font-bold text-rose-600 dark:text-rose-400">
            -{formatCurrency(stats.estMonthlyExpense, settings.currency)}
          </p>
        </div>
      </div>

      {/* Rules Grid */}
      {recurringRules.length === 0 ? (
        <section className="fintech-card">
          <EmptyState
            icon={Repeat}
            title="No recurring transactions scheduled"
            description="Automate rent, salary, SIPs, or streaming subscriptions on a daily, weekly, or monthly cadence."
            actionLabel="Create First Rule"
            onAction={() => {
              setEditingRule(null);
              setModalOpen(true);
            }}
          />
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {recurringRules.map((rule) => {
            const isActive = rule.active !== false;
            return (
              <div
                key={rule.id}
                className={`fintech-card fintech-card-hover flex flex-col justify-between p-5 ${
                  !isActive ? 'opacity-75' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <CategoryIcon category={rule.category} size="lg" />
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold leading-snug text-slate-900 dark:text-white">
                          {rule.title}
                        </h4>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {rule.category} · {rule.paymentMethod}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {isActive ? 'Active' : 'Paused'}
                    </span>
                  </div>

                  <div className="mt-4 flex items-baseline justify-between gap-2">
                    <span
                      className={`tabular-nums text-2xl font-bold ${
                        rule.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {rule.type === 'income' ? '+' : '-'}
                      {formatCurrency(rule.amount, settings.currency)}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                      <Repeat className="h-3 w-3" />
                      {rule.frequency}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <p className="flex items-center gap-1.5">
                      <CalendarClock className="h-3.5 w-3.5 text-indigo-500" />
                      Next occurrence:{' '}
                      <strong className="text-slate-700 dark:text-slate-200">
                        {formatDate(rule.nextDate, 'medium')}
                      </strong>
                    </p>
                    {rule.endDate && (
                      <p>Ends on: {formatDate(rule.endDate, 'medium')}</p>
                    )}
                    {rule.lastGeneratedDate && (
                      <p>Last logged: {formatDate(rule.lastGeneratedDate, 'medium')}</p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => {
                      toggleRecurringRule(rule.id);
                      toast.info(
                        `${isActive ? 'Paused' : 'Resumed'} "${rule.title}".`,
                        isActive ? 'Rule paused' : 'Rule resumed'
                      );
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    {isActive ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {isActive ? 'Pause' : 'Resume'}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRule(rule);
                        setModalOpen(true);
                      }}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-400"
                      aria-label={`Edit ${rule.title}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rule)}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                      aria-label={`Delete ${rule.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <RecurringModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        rule={editingRule}
        currency={settings.currency}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          deleteRecurringRule(deleteTarget.id);
          toast.success(`Deleted recurring rule "${deleteTarget.title}".`, 'Rule deleted');
          setDeleteTarget(null);
        }}
        title="Delete Recurring Rule"
        description={
          deleteTarget
            ? `Remove the recurring schedule for "${deleteTarget.title}"? Previously generated transactions will remain intact.`
            : ''
        }
        confirmLabel="Delete Rule"
      />
    </div>
  );
}
