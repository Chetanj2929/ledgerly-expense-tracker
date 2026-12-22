import React, { useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  PieChart,
  ReceiptText,
  Settings,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getBudgetSnapshot, sumByType } from '../../utils/analytics';
import { formatCompactCurrency, getMonthKey } from '../../utils/formatters';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/transactions', label: 'Transactions', icon: ReceiptText },
  { to: '/budgets', label: 'Budgets', icon: PieChart, badgeKey: 'budgetAlerts' },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/goals', label: 'Savings Goals', icon: Target },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const { transactions, budgets, settings } = useApp();

  const currentMonth = getMonthKey(new Date());
  const { alertCount, netBalance } = useMemo(() => {
    const budgetSnap = getBudgetSnapshot(budgets, transactions, currentMonth);
    return {
      alertCount: budgetSnap.overspentCount,
      netBalance: sumByType(transactions, 'income') - sumByType(transactions, 'expense'),
    };
  }, [budgets, transactions, currentMonth]);

  const initials = (settings.userName || 'User')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');

  const content = (isMobile = false) => {
    const isNarrow = !isMobile && collapsed;
    return (
      <div className="flex h-full flex-col justify-between bg-white dark:bg-[#0f1625]">
        {/* Top brand */}
        <div>
          <div
            className={`flex h-16 items-center border-b border-slate-100 dark:border-slate-800/80 ${
              isNarrow ? 'justify-center px-2' : 'justify-between px-5'
            }`}
          >
            <NavLink
              to="/"
              onClick={onCloseMobile}
              className="flex items-center gap-2.5 focus:outline-none"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25">
                <Wallet className="h-[18px] w-[18px]" strokeWidth={2.2} />
              </div>
              {!isNarrow && (
                <div className="min-w-0 leading-tight">
                  <p className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-white">
                    Ledgerly
                  </p>
                  <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                    Finance Suite
                  </p>
                </div>
              )}
            </NavLink>

            {isMobile ? (
              <button
                type="button"
                onClick={onCloseMobile}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              !isNarrow && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  className="hidden h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200/80 text-slate-400 transition-colors hover:bg-slate-50 hover:text-slate-700 dark:border-slate-700/80 dark:hover:bg-slate-800 dark:hover:text-slate-200 lg:inline-flex"
                  title="Collapse sidebar"
                  aria-label="Collapse sidebar"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
              )
            )}
          </div>

          {isNarrow && !isMobile && (
            <div className="flex justify-center pt-3">
              <button
                type="button"
                onClick={onToggleCollapse}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-200/80 text-slate-400 transition-colors hover:bg-slate-50 hover:text-slate-700 dark:border-slate-700/80 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                title="Expand sidebar"
                aria-label="Expand sidebar"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Nav items */}
          <nav
            className={`space-y-1 ${isNarrow ? 'px-2.5 py-4' : 'px-3 py-4'}`}
            aria-label="Main navigation"
          >
            {!isNarrow && (
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Menu
              </p>
            )}
            {NAV_ITEMS.map(({ to, label, icon: Icon, end, badgeKey }) => {
              const showAlert = badgeKey === 'budgetAlerts' && alertCount > 0;
              return (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={onCloseMobile}
                  title={isNarrow ? label : undefined}
                  className={({ isActive }) =>
                    `group relative flex items-center rounded-xl text-sm font-medium transition-all duration-150 ${
                      isNarrow ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
                    } ${
                      isActive
                        ? 'bg-gradient-to-r from-indigo-50 to-violet-50/70 text-indigo-700 shadow-xs ring-1 ring-indigo-100/80 dark:from-indigo-500/15 dark:to-violet-500/10 dark:text-indigo-300 dark:ring-indigo-500/25'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="flex items-center gap-3">
                        <Icon
                          className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                            isActive
                              ? 'text-indigo-600 dark:text-indigo-400'
                              : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300'
                          }`}
                          strokeWidth={isActive ? 2.2 : 1.85}
                        />
                        {!isNarrow && <span>{label}</span>}
                      </span>
                      {!isNarrow && showAlert && (
                        <span
                          className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-100 px-1.5 text-[11px] font-bold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                          title={`${alertCount} budget${alertCount > 1 ? 's' : ''} exceeded`}
                        >
                          {alertCount}
                        </span>
                      )}
                      {isNarrow && showAlert && (
                        <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#0f1625]" />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom net worth pill & user profile */}
        <div className={`space-y-3 border-t border-slate-100 dark:border-slate-800/80 ${isNarrow ? 'p-2.5' : 'p-4'}`}>
          {!isNarrow && (
            <div className="rounded-xl border border-indigo-100/80 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/70 p-3.5 dark:border-indigo-500/20 dark:from-indigo-500/10 dark:via-slate-900/60 dark:to-violet-500/10">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600/90 dark:text-indigo-300">
                  Net Balance
                </span>
                <span className="h-2 w-2 rounded-full bg-emerald-500" title="Synced to LocalStorage" />
              </div>
              <p className="tabular-nums mt-1 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                {formatCompactCurrency(netBalance, settings.currency)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {transactions.length} records stored locally
              </p>
            </div>
          )}

          <NavLink
            to="/settings"
            onClick={onCloseMobile}
            className={`flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
              isNarrow ? 'justify-center' : ''
            }`}
            title={isNarrow ? settings.userName : undefined}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white shadow-xs">
              {initials || 'U'}
            </div>
            {!isNarrow && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {settings.userName}
                </p>
                <p className="truncate text-xs text-slate-400 dark:text-slate-500">
                  {settings.currency} · Local Workspace
                </p>
              </div>
            )}
          </NavLink>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-200/80 transition-[width] duration-200 ease-out dark:border-slate-800/80 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block ${
          collapsed ? 'lg:w-[78px]' : 'lg:w-64'
        }`}
      >
        {content(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="animate-fade-in fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0f1625]">
            {content(true)}
          </aside>
        </div>
      )}
    </>
  );
}
