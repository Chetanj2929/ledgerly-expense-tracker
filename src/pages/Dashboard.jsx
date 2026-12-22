import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  PiggyBank,
  Plus,
  ReceiptText,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import StatCard from '../components/common/StatCard';
import MonthPicker from '../components/common/MonthPicker';
import CategoryIcon from '../components/common/CategoryIcon';
import ProgressBar from '../components/common/ProgressBar';
import ChartTooltip from '../components/common/ChartTooltip';
import EmptyState from '../components/common/EmptyState';
import {
  calcPercentChange,
  getBudgetSnapshot,
  getCategoryBreakdown,
  getDailySpendingSeries,
  getMonthSummary,
  getMonthlySeries,
  sumByType,
} from '../utils/analytics';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatMonthLabel,
  getMonthKey,
  shiftMonthKey,
} from '../utils/formatters';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Dashboard() {
  const { transactions, budgets, goals, settings, openAddTransaction, openEditTransaction } = useApp();
  const [selectedMonth, setSelectedMonth] = useState(getMonthKey(new Date()));
  const [cashflowView, setCashflowView] = useState('bar'); // 'bar' | 'area'
  const [spendingView, setSpendingView] = useState('daily'); // 'daily' | 'cumulative'

  const isDark = settings.theme === 'dark';
  const gridColor = isDark ? '#1e293b' : '#f1f5f9';
  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const firstName = (settings.userName || 'there').trim().split(/\s+/)[0];

  const stats = useMemo(() => {
    const allIncome = sumByType(transactions, 'income');
    const allExpenses = sumByType(transactions, 'expense');
    const totalBalance = allIncome - allExpenses;

    const current = getMonthSummary(transactions, selectedMonth);
    const prevKey = shiftMonthKey(selectedMonth, -1);
    const prev = getMonthSummary(transactions, prevKey);

    const prevEndBalance = totalBalance - (current.income - current.expenses);
    const balanceTrend =
      prevEndBalance > 0
        ? ((totalBalance - prevEndBalance) / prevEndBalance) * 100
        : null;

    return {
      totalBalance,
      balanceTrend,
      current,
      prev,
      incomeTrend: calcPercentChange(current.income, prev.income),
      expenseTrend: calcPercentChange(current.expenses, prev.expenses),
      savingsTrend: calcPercentChange(current.savings, prev.savings),
    };
  }, [transactions, selectedMonth]);

  const monthlySeries = useMemo(
    () => getMonthlySeries(transactions, 6, selectedMonth),
    [transactions, selectedMonth]
  );

  const categoryBreakdown = useMemo(
    () => getCategoryBreakdown(stats.current.transactions, 'expense'),
    [stats.current.transactions]
  );

  const dailySeries = useMemo(
    () => getDailySpendingSeries(transactions, selectedMonth),
    [transactions, selectedMonth]
  );

  const budgetSnap = useMemo(
    () => getBudgetSnapshot(budgets, transactions, selectedMonth),
    [budgets, transactions, selectedMonth]
  );

  const recentTransactions = useMemo(() => {
    const sortedAll = [...transactions].sort((a, b) =>
      a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || '').localeCompare(a.createdAt || '')
    );
    return sortedAll.slice(0, 6);
  }, [transactions]);

  const topGoals = useMemo(() => {
    return [...goals]
      .sort((a, b) => {
        const aDone = Number(a.currentAmount) >= Number(a.targetAmount) ? 1 : 0;
        const bDone = Number(b.currentAmount) >= Number(b.targetAmount) ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        return a.deadline < b.deadline ? -1 : 1;
      })
      .slice(0, 3);
  }, [goals]);

  const totalGoalSaved = useMemo(
    () => goals.reduce((s, g) => s + Number(g.currentAmount || 0), 0),
    [goals]
  );

  const avgDailySpend = useMemo(() => {
    if (dailySeries.length === 0) return 0;
    return stats.current.expenses / dailySeries.length;
  }, [dailySeries.length, stats.current.expenses]);

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const hasAnyTransactions = transactions.length > 0;

  return (
    <div className="space-y-6">
      {/* Hero header controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            {getGreeting()}, {firstName}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {todayFormatted} · Showing cash flow for{' '}
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {formatMonthLabel(selectedMonth, 'long')}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <MonthPicker monthKey={selectedMonth} onChange={setSelectedMonth} />
          <button
            type="button"
            onClick={() => openAddTransaction('expense')}
            className="btn-primary hidden cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold sm:inline-flex"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            Quick Add
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Balance"
          value={formatCurrency(stats.totalBalance, settings.currency)}
          icon={Wallet}
          trend={stats.balanceTrend}
          trendLabel={`${transactions.length} records`}
          featured
        />
        <StatCard
          label="Total Income"
          value={formatCurrency(stats.current.income, settings.currency)}
          icon={TrendingUp}
          iconTone="emerald"
          trend={stats.incomeTrend}
          trendLabel={`vs ${formatCompactCurrency(stats.prev.income, settings.currency)} prev`}
        />
        <StatCard
          label="Total Expenses"
          value={formatCurrency(stats.current.expenses, settings.currency)}
          icon={TrendingDown}
          iconTone="rose"
          trend={stats.expenseTrend}
          trendLabel={`vs ${formatCompactCurrency(stats.prev.expenses, settings.currency)} prev`}
          invertTrend
        />
        <StatCard
          label="Total Savings"
          value={formatCurrency(stats.current.savings, settings.currency)}
          icon={PiggyBank}
          iconTone="violet"
          trend={stats.savingsTrend}
          trendLabel={
            stats.current.income > 0
              ? `${stats.current.savingsRate.toFixed(1)}% rate · ${formatCompactCurrency(totalGoalSaved, settings.currency)} goals`
              : `${formatCompactCurrency(totalGoalSaved, settings.currency)} in goals`
          }
        />
      </div>

      {/* Charts Row 1: Income vs Expenses + Category Donut */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section className="fintech-card p-5 sm:p-6 xl:col-span-8">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Income vs Expenses
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                6-month cash flow trend ending {formatMonthLabel(selectedMonth, 'long')}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-3 text-xs font-medium text-slate-500 dark:text-slate-400 sm:flex">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                  Income
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-violet-400" />
                  Expenses
                </span>
              </div>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                {['bar', 'area'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setCashflowView(mode)}
                    className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold capitalize transition-all ${
                      cashflowView === mode
                        ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-400'
                        : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {hasAnyTransactions ? (
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {cashflowView === 'bar' ? (
                  <BarChart data={monthlySeries} margin={{ top: 8, right: 6, left: -8, bottom: 0 }} barGap={6}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: tickColor, fontSize: 12 }}
                      dy={6}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: tickColor, fontSize: 12 }}
                      tickFormatter={(v) => formatCompactCurrency(v, settings.currency)}
                    />
                    <Tooltip
                      cursor={{ fill: isDark ? 'rgba(99,102,241,0.08)' : 'rgba(99,102,241,0.05)' }}
                      content={<ChartTooltip currency={settings.currency} />}
                    />
                    <Bar dataKey="income" name="Income" fill="#4f46e5" radius={[6, 6, 2, 2]} maxBarSize={28} />
                    <Bar dataKey="expenses" name="Expenses" fill="#a78bfa" radius={[6, 6, 2, 2]} maxBarSize={28} />
                  </BarChart>
                ) : (
                  <AreaChart data={monthlySeries} margin={{ top: 8, right: 6, left: -8, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dashIncGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.01} />
                      </linearGradient>
                      <linearGradient id="dashExpGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: tickColor, fontSize: 12 }} dy={6} />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: tickColor, fontSize: 12 }}
                      tickFormatter={(v) => formatCompactCurrency(v, settings.currency)}
                    />
                    <Tooltip content={<ChartTooltip currency={settings.currency} />} />
                    <Area
                      type="monotone"
                      dataKey="income"
                      name="Income"
                      stroke="#4f46e5"
                      strokeWidth={2.5}
                      fill="url(#dashIncGrad)"
                      activeDot={{ r: 5, fill: '#4f46e5', stroke: '#fff', strokeWidth: 2 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="expenses"
                      name="Expenses"
                      stroke="#8b5cf6"
                      strokeWidth={2.5}
                      fill="url(#dashExpGrad)"
                      activeDot={{ r: 5, fill: '#8b5cf6', stroke: '#fff', strokeWidth: 2 }}
                    />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={TrendingUp}
              title="No cash flow data yet"
              description="Add your first income or expense transaction to see monthly trends."
              actionLabel="Add Transaction"
              onAction={() => openAddTransaction('income')}
              compact
            />
          )}
        </section>

        {/* Expense Category Donut */}
        <section className="fintech-card flex flex-col p-5 sm:p-6 xl:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Expense Breakdown
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatMonthLabel(selectedMonth, 'long')}
              </p>
            </div>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 transition-colors hover:text-indigo-700 dark:text-indigo-400"
            >
              Details <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {categoryBreakdown.length > 0 ? (
            <>
              <div className="relative h-[195px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={84}
                      paddingAngle={2.5}
                      stroke="none"
                    >
                      {categoryBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={
                        <ChartTooltip
                          currency={settings.currency}
                          formatter={(val, entry) =>
                            `${formatCurrency(val, settings.currency)} (${entry.payload.percent.toFixed(1)}%)`
                          }
                        />
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Spent
                  </span>
                  <span className="tabular-nums mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
                    {formatCompactCurrency(stats.current.expenses, settings.currency)}
                  </span>
                </div>
              </div>

              <div className="mt-3 space-y-2.5">
                {categoryBreakdown.slice(0, 5).map((cat) => (
                  <div key={cat.name} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                        {cat.name}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="tabular-nums text-slate-400 dark:text-slate-500">
                        {cat.percent.toFixed(0)}%
                      </span>
                      <span className="tabular-nums w-[72px] text-right font-semibold text-slate-900 dark:text-slate-100">
                        {formatCompactCurrency(cat.value, settings.currency)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyState
              icon={ReceiptText}
              title="No expenses this month"
              description="Record an expense in this month to visualize your category breakdown."
              actionLabel="Add Expense"
              onAction={() => openAddTransaction('expense')}
              compact
            />
          )}
        </section>
      </div>

      {/* Charts Row 2: Monthly Spending Graph + Recent Transactions */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section className="fintech-card p-5 sm:p-6 xl:col-span-7">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Monthly Spending Activity
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Avg daily spend:{' '}
                <span className="tabular-nums font-semibold text-slate-700 dark:text-slate-200">
                  {formatCurrency(avgDailySpend, settings.currency)}
                </span>{' '}
                in {formatMonthLabel(selectedMonth, 'short')}
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
              {[
                { id: 'daily', label: 'Daily' },
                { id: 'cumulative', label: 'Cumulative' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSpendingView(m.id)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
                    spendingView === m.id
                      ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-400'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {stats.current.expenses > 0 ? (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailySeries} margin={{ top: 8, right: 6, left: -8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="spendCurveGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: tickColor, fontSize: 11 }}
                    interval="preserveStartEnd"
                    dy={6}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: tickColor, fontSize: 11 }}
                    tickFormatter={(v) => formatCompactCurrency(v, settings.currency)}
                  />
                  <Tooltip
                    labelFormatter={(lbl) => `${formatMonthLabel(selectedMonth, 'short')} ${lbl}`}
                    content={<ChartTooltip currency={settings.currency} />}
                  />
                  <Area
                    type="monotone"
                    dataKey={spendingView === 'daily' ? 'amount' : 'cumulative'}
                    name={spendingView === 'daily' ? 'Daily Spend' : 'Cumulative Spend'}
                    stroke="#6366f1"
                    strokeWidth={2.5}
                    fill="url(#spendCurveGrad)"
                    activeDot={{ r: 5, fill: '#4f46e5', stroke: '#fff', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={TrendingDown}
              title="No spending activity recorded"
              description={`No expense entries were found for ${formatMonthLabel(selectedMonth, 'long')}.`}
              compact
            />
          )}
        </section>

        {/* Recent Transactions */}
        <section className="fintech-card flex flex-col p-5 sm:p-6 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Recent Transactions
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest activity across all accounts
              </p>
            </div>
            <Link
              to="/transactions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 transition-colors hover:text-indigo-700 dark:text-indigo-400"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentTransactions.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {recentTransactions.map((txn) => (
                <button
                  key={txn.id}
                  type="button"
                  onClick={() => openEditTransaction(txn)}
                  className="group -mx-2 flex w-[calc(100%+16px)] cursor-pointer items-center justify-between gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <CategoryIcon category={txn.category} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 transition-colors group-hover:text-indigo-600 dark:text-slate-100 dark:group-hover:text-indigo-400">
                        {txn.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500">
                        <span>{formatDate(txn.date, 'short')}</span>
                        <span>·</span>
                        <span className="truncate">{txn.paymentMethod}</span>
                      </p>
                    </div>
                  </div>
                  <span
                    className={`tabular-nums shrink-0 text-sm font-semibold ${
                      txn.type === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {txn.type === 'income' ? '+' : '-'}
                    {formatCurrency(txn.amount, settings.currency)}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={ReceiptText}
              title="No transactions yet"
              description="Start logging income and expenses to see your ledger here."
              actionLabel="Add Transaction"
              onAction={() => openAddTransaction('expense')}
              compact
            />
          )}
        </section>
      </div>

      {/* Bottom Snapshot Row: Budgets + Goals */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Budgets Snapshot */}
        <section className="fintech-card p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Budget Watchlist
              </h3>
              {budgetSnap.overspentCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                  <AlertTriangle className="h-3 w-3" />
                  {budgetSnap.overspentCount} over
                </span>
              )}
            </div>
            <Link
              to="/budgets"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
            >
              Manage budgets <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {budgetSnap.categoryItems.length > 0 ? (
            <div className="space-y-4">
              {budgetSnap.categoryItems.slice(0, 3).map((item) => (
                <div key={item.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-100">
                      <CategoryIcon category={item.category} size="sm" />
                      <span>{item.category}</span>
                    </div>
                    <span className="tabular-nums text-slate-500 dark:text-slate-400">
                      <span
                        className={`font-semibold ${
                          item.status === 'over'
                            ? 'text-rose-600 dark:text-rose-400'
                            : item.status === 'warning'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {formatCurrency(item.spent, settings.currency)}
                      </span>{' '}
                      / {formatCurrency(item.limit, settings.currency)}
                    </span>
                  </div>
                  <ProgressBar value={item.percent} status={item.status} height="h-2" />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={AlertTriangle}
              title="No budgets configured"
              description="Set category spending limits to receive overspending alerts."
              compact
            />
          )}
        </section>

        {/* Savings Goals Snapshot */}
        <section className="fintech-card p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Savings Goals
            </h3>
            <Link
              to="/goals"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
            >
              All goals <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {topGoals.length > 0 ? (
            <div className="space-y-4">
              {topGoals.map((goal) => {
                const pct =
                  goal.targetAmount > 0
                    ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100)
                    : 0;
                return (
                  <div key={goal.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: goal.color || '#4f46e5' }}
                        />
                        <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                          {goal.name}
                        </span>
                      </div>
                      <span className="tabular-nums shrink-0 text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {formatCompactCurrency(goal.currentAmount, settings.currency)}
                        </span>{' '}
                        / {formatCompactCurrency(goal.targetAmount, settings.currency)} ({pct.toFixed(0)}%)
                      </span>
                    </div>
                    <ProgressBar value={pct} color={goal.color || '#4f46e5'} height="h-2" />
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={Target}
              title="No savings goals yet"
              description="Create a savings target to track milestones alongside your spending."
              compact
            />
          )}
        </section>
      </div>
    </div>
  );
}
