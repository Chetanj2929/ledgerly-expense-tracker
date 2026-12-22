import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  BarChart3,
  CalendarDays,
  CreditCard,
  Flame,
  Lightbulb,
  PiggyBank,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import StatCard from '../components/common/StatCard';
import ChartTooltip from '../components/common/ChartTooltip';
import CategoryIcon from '../components/common/CategoryIcon';
import EmptyState from '../components/common/EmptyState';
import MonthComparisonCard from '../components/analytics/MonthComparisonCard';
import CustomReportCard from '../components/analytics/CustomReportCard';
import {
  getBudgetSnapshot,
  getCategoryBreakdown,
  getMonthOverMonthComparison,
  getMonthlySeries,
  getPaymentMethodBreakdown,
  getTransactionsForTimeframe,
  getWeekdayVsWeekend,
  sumByType,
} from '../utils/analytics';
import {
  formatCompactCurrency,
  formatCurrency,
  getMonthKey,
} from '../utils/formatters';
import { roundMoney, subtractMoney } from '../utils/validation';

const TIMEFRAMES = [
  { id: '3m', label: '3M' },
  { id: '6m', label: '6M' },
  { id: '12m', label: '12M' },
  { id: 'ytd', label: 'YTD' },
  { id: 'all', label: 'All Time' },
];

export default function Analytics() {
  const { transactions, budgets, settings, openAddTransaction } = useApp();
  const [timeframe, setTimeframe] = useState('6m');

  const isDark = settings.theme === 'dark';
  const gridColor = isDark ? '#1e293b' : '#f1f5f9';
  const tickColor = isDark ? '#94a3b8' : '#64748b';

  const currentMonthKey = getMonthKey(new Date());

  const scoped = useMemo(
    () => getTransactionsForTimeframe(transactions, timeframe),
    [transactions, timeframe]
  );

  const metrics = useMemo(() => {
    const income = sumByType(scoped.transactions, 'income');
    const expenses = sumByType(scoped.transactions, 'expense');
    const netSavings = subtractMoney(income, expenses);
    const savingsRate = income > 0 ? (netSavings / income) * 100 : 0;
    const avgDailySpend = scoped.dayCount > 0 ? roundMoney(expenses / scoped.dayCount) : 0;
    const avgMonthlySpend = scoped.monthCount > 0 ? roundMoney(expenses / scoped.monthCount) : 0;
    const avgMonthlyIncome = scoped.monthCount > 0 ? roundMoney(income / scoped.monthCount) : 0;
    return {
      income,
      expenses,
      netSavings,
      savingsRate,
      avgDailySpend,
      avgMonthlySpend,
      avgMonthlyIncome,
    };
  }, [scoped]);

  const monthlySeries = useMemo(() => {
    const months =
      timeframe === '3m'
        ? 3
        : timeframe === '6m'
          ? 6
          : timeframe === '12m'
            ? 12
            : Math.max(6, scoped.monthCount);
    return getMonthlySeries(transactions, months, currentMonthKey);
  }, [transactions, timeframe, scoped.monthCount, currentMonthKey]);

  const expenseCategories = useMemo(
    () => getCategoryBreakdown(scoped.transactions, 'expense'),
    [scoped.transactions]
  );

  const paymentMethods = useMemo(
    () => getPaymentMethodBreakdown(scoped.transactions, 'expense'),
    [scoped.transactions]
  );

  const weekSplit = useMemo(
    () => getWeekdayVsWeekend(scoped.transactions),
    [scoped.transactions]
  );

  const mom = useMemo(
    () => getMonthOverMonthComparison(transactions, currentMonthKey),
    [transactions, currentMonthKey]
  );

  const budgetSnap = useMemo(
    () => getBudgetSnapshot(budgets, transactions, currentMonthKey),
    [budgets, transactions, currentMonthKey]
  );

  const topCategory = expenseCategories[0] || null;
  const lowestCategory =
    expenseCategories.length > 1 ? expenseCategories[expenseCategories.length - 1] : null;
  const topPayment = paymentMethods[0] || null;

  const avgExpenseRef = useMemo(() => {
    const nonZero = monthlySeries.filter((m) => m.expenses > 0);
    if (nonZero.length === 0) return 0;
    return roundMoney(nonZero.reduce((s, m) => s + m.expenses, 0) / nonZero.length);
  }, [monthlySeries]);

  // Real data-driven financial insights (zero invented metrics)
  const insights = useMemo(() => {
    if (scoped.transactions.length === 0) return [];
    const list = [];

    if (metrics.income > 0) {
      if (metrics.savingsRate >= 30) {
        list.push({
          title: 'Strong savings rate',
          body: `Retained ${metrics.savingsRate.toFixed(1)}% of income (${formatCurrency(metrics.netSavings, settings.currency)}), beating the 20% benchmark.`,
        });
      } else if (metrics.savingsRate >= 0) {
        list.push({
          title: 'Savings opportunity',
          body: `Savings rate is ${metrics.savingsRate.toFixed(1)}%. Trimming 10% of expenses would free ${formatCurrency(metrics.expenses * 0.1, settings.currency)}.`,
        });
      } else {
        list.push({
          title: 'Deficit detected',
          body: `Expenses exceeded income by ${formatCurrency(Math.abs(metrics.netSavings), settings.currency)} in this range.`,
        });
      }
    }

    if (mom.hasPreviousData && mom.expenseChange.hasBaseline) {
      const verb = mom.expenseChange.delta >= 0 ? 'rose' : 'dropped';
      list.push({
        title: `Monthly spending ${verb}`,
        body: `This month's expenses ${verb} ${Math.abs(mom.expenseChange.percent).toFixed(1)}% vs ${mom.prevMonthLabel} (${formatCurrency(Math.abs(mom.expenseChange.delta), settings.currency)} difference).`,
      });
    }

    if (topCategory) {
      list.push({
        title: `Highest category: ${topCategory.name}`,
        body: `${topCategory.percent.toFixed(1)}% of spend (${formatCurrency(topCategory.value, settings.currency)} across ${topCategory.count} txns).`,
      });
    }

    if (lowestCategory) {
      list.push({
        title: `Lowest category: ${lowestCategory.name}`,
        body: `Only ${lowestCategory.percent.toFixed(1)}% of spend (${formatCurrency(lowestCategory.value, settings.currency)} across ${lowestCategory.count} txn${lowestCategory.count > 1 ? 's' : ''}).`,
      });
    }

    if (budgetSnap.monthlyLimit > 0) {
      list.push({
        title: 'Current budget utilization',
        body: `Used ${budgetSnap.overallPercent.toFixed(1)}% of this month's ${formatCurrency(budgetSnap.monthlyLimit, settings.currency)} cap${budgetSnap.overspentCount > 0 ? ` (${budgetSnap.overspentCount} category exceeded).` : '.'}`,
      });
    }

    if (topPayment) {
      list.push({
        title: `Top payment channel: ${topPayment.name}`,
        body: `${topPayment.percent.toFixed(0)}% of outgoing spend (${formatCurrency(topPayment.value, settings.currency)}) flowed via ${topPayment.name}.`,
      });
    }

    return list.slice(0, 6);
  }, [scoped.transactions.length, metrics, mom, topCategory, lowestCategory, budgetSnap, topPayment, settings.currency]);

  if (transactions.length === 0) {
    return (
      <section className="fintech-card">
        <EmptyState
          icon={BarChart3}
          title="No analytics data available yet"
          description="Add income and expense transactions or import a CSV to unlock trends, comparisons, insights, and custom date-range reports."
          actionLabel="Add Transaction"
          onAction={() => openAddTransaction('expense')}
        />
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Timeframe switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Financial Analytics
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Analyzing {scoped.transactions.length} transactions across {scoped.dayCount} days
          </p>
        </div>

        <div className="inline-flex w-fit flex-wrap rounded-xl border border-slate-200/80 bg-white p-1 shadow-xs dark:border-slate-700/80 dark:bg-[#111827]">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf.id}
              type="button"
              onClick={() => setTimeframe(tf.id)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                timeframe === tf.id
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      {/* Insight KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Savings Percentage"
          value={`${metrics.savingsRate.toFixed(1)}%`}
          icon={PiggyBank}
          subtext={`Net ${formatCompactCurrency(metrics.netSavings, settings.currency)} retained`}
          featured
        />
        <StatCard
          label="Average Daily Spending"
          value={formatCurrency(metrics.avgDailySpend, settings.currency)}
          icon={CalendarDays}
          iconTone="indigo"
          subtext={`Avg ${formatCompactCurrency(metrics.avgMonthlySpend, settings.currency)} / month`}
        />
        <StatCard
          label="Top Expense Category"
          value={topCategory ? topCategory.name : '—'}
          icon={Flame}
          iconTone="rose"
          subtext={
            topCategory
              ? `${topCategory.percent.toFixed(1)}% · ${formatCompactCurrency(topCategory.value, settings.currency)}`
              : 'No expenses in range'
          }
        />
        <StatCard
          label="Avg Monthly Income"
          value={formatCurrency(metrics.avgMonthlyIncome, settings.currency)}
          icon={TrendingUp}
          iconTone="emerald"
          subtext={`Total ${formatCompactCurrency(metrics.income, settings.currency)} earned`}
        />
      </div>

      {/* Month-over-Month Comparison */}
      <MonthComparisonCard transactions={transactions} currency={settings.currency} />

      {/* Smart Insights Grid */}
      {insights.length > 0 ? (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {insights.map((ins) => (
            <div
              key={ins.title}
              className="rounded-2xl border border-indigo-100/90 bg-gradient-to-br from-indigo-50/75 via-white to-violet-50/55 p-4 dark:border-indigo-500/20 dark:from-indigo-500/10 dark:via-[#111827] dark:to-violet-500/10"
            >
              <div className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                <Lightbulb className="h-3.5 w-3.5 shrink-0" />
                {ins.title}
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {ins.body}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="fintech-card p-5 text-center text-xs text-slate-500 dark:text-slate-400">
          Add more transactions inside the selected timeframe to generate data-backed insights.
        </div>
      )}

      {/* Charts Row 1: Income vs Expense Comparison + Monthly Expense Analysis */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section className="fintech-card p-5 sm:p-6 xl:col-span-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Income vs Expense Comparison
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Monthly bars with net savings overlay line
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                Income
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-violet-400" />
                Expenses
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-0.5 w-3 rounded-full bg-emerald-500" />
                Savings
              </span>
            </div>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthlySeries} margin={{ top: 10, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: tickColor, fontSize: 12 }} dy={6} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: tickColor, fontSize: 12 }}
                  tickFormatter={(v) => formatCompactCurrency(v, settings.currency)}
                />
                <Tooltip content={<ChartTooltip currency={settings.currency} />} />
                <Bar dataKey="income" name="Income" fill="#4f46e5" radius={[5, 5, 0, 0]} maxBarSize={24} />
                <Bar dataKey="expenses" name="Expenses" fill="#a78bfa" radius={[5, 5, 0, 0]} maxBarSize={24} />
                <Line
                  type="monotone"
                  dataKey="savings"
                  name="Net Savings"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#10b981', strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="fintech-card p-5 sm:p-6 xl:col-span-5">
          <div className="mb-5">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Monthly Expense Analysis
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dashed line shows average monthly spend ({formatCompactCurrency(avgExpenseRef, settings.currency)})
            </p>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries} margin={{ top: 10, right: 8, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="expenseBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7c3aed" />
                    <stop offset="100%" stopColor="#4f46e5" />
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
                {avgExpenseRef > 0 && (
                  <ReferenceLine
                    y={avgExpenseRef}
                    stroke="#f59e0b"
                    strokeDasharray="4 4"
                    strokeWidth={1.75}
                  />
                )}
                <Bar
                  dataKey="expenses"
                  name="Monthly Expenses"
                  fill="url(#expenseBarGrad)"
                  radius={[7, 7, 2, 2]}
                  maxBarSize={38}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Category Breakdown Full Card */}
      <section className="fintech-card p-5 sm:p-6">
        <div className="mb-5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Category Breakdown
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ranked expense distribution with transaction count and average ticket size
          </p>
        </div>

        {expenseCategories.length > 0 ? (
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="relative h-[260px] w-full lg:col-span-4">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseCategories}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={104}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {expenseCategories.map((entry) => (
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
                  Total Spend
                </span>
                <span className="tabular-nums mt-0.5 text-xl font-bold text-slate-900 dark:text-white">
                  {formatCompactCurrency(metrics.expenses, settings.currency)}
                </span>
              </div>
            </div>

            <div className="space-y-3 lg:col-span-8">
              {expenseCategories.map((cat) => (
                <div
                  key={cat.name}
                  className="grid grid-cols-1 items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/40 px-3.5 py-2.5 dark:border-slate-800/80 dark:bg-slate-800/30 sm:grid-cols-12 sm:gap-3"
                >
                  <div className="flex min-w-0 items-center gap-2.5 sm:col-span-4">
                    <CategoryIcon category={cat.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                        {cat.name}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {cat.count} txn{cat.count === 1 ? '' : 's'} · avg {formatCompactCurrency(cat.avg, settings.currency)}
                      </p>
                    </div>
                  </div>
                  <div className="sm:col-span-5">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-700/60">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(2, cat.percent)}%`, backgroundColor: cat.color }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:col-span-3 sm:justify-end sm:gap-3">
                    <span className="tabular-nums text-xs font-medium text-slate-500 dark:text-slate-400">
                      {cat.percent.toFixed(1)}%
                    </span>
                    <span className="tabular-nums text-sm font-semibold text-slate-900 dark:text-white">
                      {formatCurrency(cat.value, settings.currency)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <EmptyState icon={Award} title="No expenses in this period" compact />
        )}
      </section>

      {/* Bottom Row: Payment Methods + Weekday vs Weekend */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="fintech-card p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <CreditCard className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Payment Method Mix
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Total spending grouped by payment channel
              </p>
            </div>
          </div>

          {paymentMethods.length > 0 ? (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={paymentMethods}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                  <XAxis
                    type="number"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: tickColor, fontSize: 11 }}
                    tickFormatter={(v) => formatCompactCurrency(v, settings.currency)}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={96}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: tickColor, fontSize: 12 }}
                  />
                  <Tooltip content={<ChartTooltip currency={settings.currency} />} />
                  <Bar dataKey="value" name="Spent" fill="#6366f1" radius={[0, 6, 6, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState icon={CreditCard} title="No payment data" compact />
          )}
        </section>

        <section className="fintech-card flex flex-col justify-between p-5 sm:p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Weekday vs Weekend Spending
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Compare how your average transaction size shifts on weekends
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {weekSplit.map((bucket, idx) => (
              <div
                key={bucket.name}
                className={`rounded-2xl border p-4 ${
                  idx === 0
                    ? 'border-indigo-100 bg-indigo-50/50 dark:border-indigo-500/20 dark:bg-indigo-500/10'
                    : 'border-violet-100 bg-violet-50/50 dark:border-violet-500/20 dark:bg-violet-500/10'
                }`}
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {bucket.name}
                </p>
                <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                  {formatCurrency(bucket.total, settings.currency)}
                </p>
                <p className="tabular-nums mt-2 text-xs text-slate-500 dark:text-slate-400">
                  {bucket.count} transactions · avg{' '}
                  <strong className="text-slate-700 dark:text-slate-200">
                    {formatCurrency(bucket.avg, settings.currency)}
                  </strong>
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300">
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              Spending Rhythm:{' '}
            </span>
            {weekSplit[0].count === 0 && weekSplit[1].count === 0
              ? 'Not enough expense records to compare weekdays vs weekends.'
              : weekSplit[1].avg > weekSplit[0].avg
                ? `Average weekend transaction is ${formatCurrency(weekSplit[1].avg - weekSplit[0].avg, settings.currency)} higher than weekdays.`
                : `Average weekday transaction is ${formatCurrency(weekSplit[0].avg - weekSplit[1].avg, settings.currency)} higher than weekends.`}
          </div>
        </section>
      </div>

      {/* Custom Date-Range Report Generator */}
      <CustomReportCard transactions={transactions} currency={settings.currency} />
    </div>
  );
}
