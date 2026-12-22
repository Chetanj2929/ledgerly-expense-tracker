import React from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, Moon, Plus, Sun } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getCurrencyMeta } from '../../data/categories';

const ROUTE_META = {
  '/': {
    title: 'Dashboard',
    subtitle: 'Overview of your cash flow, budgets, and goals',
  },
  '/transactions': {
    title: 'Transactions',
    subtitle: 'Search, filter, sort, and manage every record',
  },
  '/budgets': {
    title: 'Budgets',
    subtitle: 'Plan monthly limits and monitor overspending alerts',
  },
  '/analytics': {
    title: 'Analytics',
    subtitle: 'Visual insights into spending habits and savings rate',
  },
  '/goals': {
    title: 'Savings Goals',
    subtitle: 'Track milestones and stay ahead of target deadlines',
  },
  '/settings': {
    title: 'Settings',
    subtitle: 'Customize currency, appearance, and workspace data',
  },
};

export default function Topbar({ onOpenMobileMenu }) {
  const { pathname } = useLocation();
  const { settings, toggleTheme, openAddTransaction } = useApp();
  const meta = ROUTE_META[pathname] || ROUTE_META['/'];
  const currencyMeta = getCurrencyMeta(settings.currency);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/75 bg-white/85 px-4 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B0F19]/85 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-[18px] w-[18px]" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
            {meta.title}
          </h1>
          <p className="hidden truncate text-xs text-slate-500 dark:text-slate-400 sm:block">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
        {/* Currency pill */}
        <span
          className="hidden items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-50/80 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300 sm:inline-flex"
          title={`Active currency: ${currencyMeta.name}`}
        >
          <span>{currencyMeta.symbol}</span>
          <span>{currencyMeta.code}</span>
        </span>

        {/* Theme toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-600 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:bg-slate-800 dark:hover:text-indigo-300"
          title={settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {settings.theme === 'dark' ? (
            <Sun className="h-[17px] w-[17px]" />
          ) : (
            <Moon className="h-[17px] w-[17px]" />
          )}
        </button>

        {/* Global Quick Add button */}
        <button
          type="button"
          onClick={() => openAddTransaction('expense')}
          className="btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold sm:px-3.5 sm:text-sm"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
          <span className="hidden sm:inline">Add Transaction</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>
    </header>
  );
}
