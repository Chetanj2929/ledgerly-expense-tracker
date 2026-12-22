import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { GOAL_CATEGORIES } from '../data/categories';
import { LucideIconByName } from '../components/common/CategoryIcon';
import ProgressBar from '../components/common/ProgressBar';
import EmptyState from '../components/common/EmptyState';
import ConfirmDialog from '../components/common/ConfirmDialog';
import GoalModal from '../components/modals/GoalModal';
import GoalContributeModal from '../components/modals/GoalContributeModal';
import { daysUntil, formatCurrency, formatDate } from '../utils/formatters';

function getGoalIconName(category) {
  return GOAL_CATEGORIES.find((c) => c.id === category)?.icon || 'Target';
}

export default function SavingsGoals() {
  const { goals, settings, addGoal, updateGoal, adjustGoalAmount, deleteGoal } = useApp();
  const toast = useToast();

  const [filter, setFilter] = useState('all'); // 'all' | 'active' | 'completed'
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [fundGoal, setFundGoal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const summary = useMemo(() => {
    const totalSaved = goals.reduce((s, g) => s + Number(g.currentAmount || 0), 0);
    const totalTarget = goals.reduce((s, g) => s + Number(g.targetAmount || 0), 0);
    const completed = goals.filter((g) => Number(g.currentAmount) >= Number(g.targetAmount)).length;
    const active = goals.length - completed;
    const overallPercent = totalTarget > 0 ? Math.min(100, (totalSaved / totalTarget) * 100) : 0;
    return { totalSaved, totalTarget, completed, active, overallPercent };
  }, [goals]);

  const visibleGoals = useMemo(() => {
    return goals.filter((g) => {
      const done = Number(g.currentAmount) >= Number(g.targetAmount);
      if (filter === 'active') return !done;
      if (filter === 'completed') return done;
      return true;
    });
  }, [goals, filter]);

  const handleSaveGoal = (form) => {
    if (editingGoal) {
      updateGoal(editingGoal.id, form);
      toast.success(`Updated "${form.name.trim()}".`, 'Goal updated');
    } else {
      addGoal(form);
      toast.success(`Created savings goal "${form.name.trim()}".`, 'Goal created');
    }
  };

  const handleContribute = (delta) => {
    if (!fundGoal) return;
    adjustGoalAmount(fundGoal.id, delta);
    if (delta > 0) {
      const next = Number(fundGoal.currentAmount) + delta;
      const reached = next >= Number(fundGoal.targetAmount);
      toast.success(
        reached
          ? `Added ${formatCurrency(delta, settings.currency)} — you reached "${fundGoal.name}"!`
          : `Added ${formatCurrency(delta, settings.currency)} to "${fundGoal.name}".`,
        reached ? 'Goal completed!' : 'Funds added'
      );
    } else {
      toast.info(
        `Withdrew ${formatCurrency(Math.abs(delta), settings.currency)} from "${fundGoal.name}".`,
        'Funds withdrawn'
      );
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteGoal(deleteTarget.id);
    toast.success(`Deleted goal "${deleteTarget.name}".`, 'Goal deleted');
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Savings Goals
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Track milestones, deadlines, and recommended monthly contributions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingGoal(null);
            setGoalModalOpen(true);
          }}
          className="btn-primary inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          Create Savings Goal
        </button>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="mesh-indigo rounded-2xl p-5 text-white shadow-lg shadow-indigo-500/15">
          <p className="text-xs font-medium uppercase tracking-wider text-indigo-100/85">
            Total Saved
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold">
            {formatCurrency(summary.totalSaved, settings.currency)}
          </p>
          <p className="mt-2 text-xs text-indigo-100/85">
            {summary.overallPercent.toFixed(1)}% of all targets combined
          </p>
        </div>
        <div className="fintech-card p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Combined Target
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
            {formatCurrency(summary.totalTarget, settings.currency)}
          </p>
          <p className="tabular-nums mt-2 text-xs text-slate-500 dark:text-slate-400">
            {formatCurrency(Math.max(0, summary.totalTarget - summary.totalSaved), settings.currency)} remaining
          </p>
        </div>
        <div className="fintech-card p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Active Goals
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
            {summary.active}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Currently in progress
          </p>
        </div>
        <div className="fintech-card p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Completed Goals
          </p>
          <p className="tabular-nums mt-1.5 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {summary.completed}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Milestones reached
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex rounded-xl border border-slate-200/80 bg-white p-1 shadow-xs dark:border-slate-700/80 dark:bg-[#111827]">
        {[
          { id: 'all', label: `All (${goals.length})` },
          { id: 'active', label: `Active (${summary.active})` },
          { id: 'completed', label: `Completed (${summary.completed})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
              filter === tab.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Goals Grid */}
      {visibleGoals.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visibleGoals.map((goal) => {
            const pct =
              goal.targetAmount > 0
                ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100)
                : 0;
            const remaining = Math.max(0, Number(goal.targetAmount) - Number(goal.currentAmount));
            const isCompleted = Number(goal.currentAmount) >= Number(goal.targetAmount);
            const daysLeft = daysUntil(goal.deadline);
            const monthsLeft = Math.max(1, daysLeft / 30);
            const monthlyNeeded = !isCompleted && remaining > 0 ? remaining / monthsLeft : 0;

            return (
              <div
                key={goal.id}
                className="fintech-card fintech-card-hover flex flex-col justify-between p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                        style={{ backgroundColor: goal.color || '#4f46e5' }}
                      >
                        <LucideIconByName name={getGoalIconName(goal.category)} className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-bold leading-snug text-slate-900 dark:text-white">
                          {goal.name}
                        </h3>
                        <p className="text-xs font-medium text-slate-400">{goal.category}</p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingGoal(goal);
                          setGoalModalOpen(true);
                        }}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-400"
                        aria-label={`Edit ${goal.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(goal)}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                        aria-label={`Delete ${goal.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {goal.notes && (
                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {goal.notes}
                    </p>
                  )}

                  <div className="mt-5 flex items-baseline justify-between gap-2">
                    <div>
                      <span className="tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
                        {formatCurrency(goal.currentAmount, settings.currency)}
                      </span>
                      <span className="tabular-nums ml-1.5 text-xs text-slate-500 dark:text-slate-400">
                        / {formatCurrency(goal.targetAmount, settings.currency)}
                      </span>
                    </div>
                    <span
                      className="tabular-nums rounded-full px-2.5 py-0.5 text-xs font-bold"
                      style={{
                        backgroundColor: `${goal.color || '#4f46e5'}1A`,
                        color: goal.color || '#4f46e5',
                      }}
                    >
                      {pct.toFixed(0)}%
                    </span>
                  </div>

                  <ProgressBar
                    value={pct}
                    color={isCompleted ? '#10b981' : goal.color || '#4f46e5'}
                    height="h-2.5"
                    className="mt-2.5"
                  />

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(goal.deadline, 'medium')}
                    </span>

                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Completed
                      </span>
                    ) : daysLeft < 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 font-semibold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                        <Clock className="h-3 w-3" />
                        {Math.abs(daysLeft)}d past due
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        <Clock className="h-3 w-3" />
                        {daysLeft} days left
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800/80">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {isCompleted ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                          <Sparkles className="h-3.5 w-3.5" />
                          Target achieved!
                        </span>
                      ) : (
                        <>
                          Save{' '}
                          <span className="tabular-nums font-semibold text-slate-800 dark:text-slate-100">
                            {formatCurrency(Math.ceil(monthlyNeeded), settings.currency)}
                          </span>
                          /mo
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setFundGoal(goal)}
                      className="cursor-pointer rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                    >
                      {isCompleted ? 'Adjust' : '+ Add Funds'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <section className="fintech-card">
          <EmptyState
            icon={Target}
            title={
              goals.length === 0
                ? 'No savings goals yet'
                : `No ${filter} goals found`
            }
            description={
              goals.length === 0
                ? 'Define your first financial milestone — like an emergency fund or dream trip — and watch your progress grow.'
                : 'Switch filter tabs or create a new savings goal.'
            }
            actionLabel="Create Savings Goal"
            onAction={() => {
              setEditingGoal(null);
              setGoalModalOpen(true);
            }}
          />
        </section>
      )}

      <GoalModal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        goal={editingGoal}
        currency={settings.currency}
        onSave={handleSaveGoal}
      />

      <GoalContributeModal
        open={Boolean(fundGoal)}
        onClose={() => setFundGoal(null)}
        goal={fundGoal}
        currency={settings.currency}
        onSubmit={handleContribute}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Savings Goal"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Goal"
      />
    </div>
  );
}
