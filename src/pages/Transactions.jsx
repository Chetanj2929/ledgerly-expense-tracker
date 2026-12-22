import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Pencil,
  Plus,
  ReceiptText,
  Repeat,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '../data/categories';
import CategoryIcon from '../components/common/CategoryIcon';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import CsvImportModal from '../components/modals/CsvImportModal';
import RecurringSection from '../components/transactions/RecurringSection';
import { filterAndSortTransactions, sumByType } from '../utils/analytics';
import {
  exportTransactionsToCsv,
  formatCurrency,
  formatDate,
} from '../utils/formatters';
import { getDuplicateIdSet, subtractMoney } from '../utils/validation';

const DATE_PRESETS = [
  { id: 'all', label: 'All Dates' },
  { id: 'this_month', label: 'This Month' },
  { id: 'last_month', label: 'Last Month' },
  { id: 'last_30', label: 'Last 30 Days' },
  { id: 'last_90', label: 'Last 90 Days' },
  { id: 'custom', label: 'Custom Range' },
];

export default function Transactions() {
  const {
    transactions,
    recurringRules,
    settings,
    openAddTransaction,
    openEditTransaction,
    deleteTransaction,
    bulkDeleteTransactions,
  } = useApp();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState(
    searchParams.get('tab') === 'recurring' ? 'recurring' : 'ledger'
  );
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [type, setType] = useState(searchParams.get('type') || 'all');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [paymentMethod, setPaymentMethod] = useState('all');
  const [datePreset, setDatePreset] = useState(searchParams.get('date') || 'all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [onlyDuplicates, setOnlyDuplicates] = useState(false);
  const [sortBy, setSortBy] = useState('date_desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);

  // Sync URL deep-link changes
  useEffect(() => {
    const paramCat = searchParams.get('category');
    const paramType = searchParams.get('type');
    const paramDate = searchParams.get('date');
    const paramTab = searchParams.get('tab');
    if (paramCat) setCategory(paramCat);
    if (paramType) setType(paramType);
    if (paramDate) setDatePreset(paramDate);
    if (paramTab === 'recurring') setActiveTab('recurring');
  }, [searchParams]);

  // Reset pagination & bulk selection when filters change
  useEffect(() => {
    setPage(1);
    setSelectedIds([]);
  }, [search, type, category, paymentMethod, datePreset, dateFrom, dateTo, onlyDuplicates, sortBy, pageSize]);

  const duplicateIdSet = useMemo(() => getDuplicateIdSet(transactions), [transactions]);

  const filtered = useMemo(
    () =>
      filterAndSortTransactions(transactions, {
        search,
        type,
        category,
        paymentMethod,
        datePreset,
        dateFrom,
        dateTo,
        onlyDuplicates,
        sortBy,
      }),
    [transactions, search, type, category, paymentMethod, datePreset, dateFrom, dateTo, onlyDuplicates, sortBy]
  );

  const summary = useMemo(() => {
    const income = sumByType(filtered, 'income');
    const expenses = sumByType(filtered, 'expense');
    return { count: filtered.length, income, expenses, net: subtractMoney(income, expenses) };
  }, [filtered]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const hasActiveFilters =
    search.trim() !== '' ||
    type !== 'all' ||
    category !== 'all' ||
    paymentMethod !== 'all' ||
    datePreset !== 'all' ||
    dateFrom !== '' ||
    dateTo !== '' ||
    onlyDuplicates;

  const resetFilters = () => {
    setSearch('');
    setType('all');
    setCategory('all');
    setPaymentMethod('all');
    setDatePreset('all');
    setDateFrom('');
    setDateTo('');
    setOnlyDuplicates(false);
    setSortBy('date_desc');
    if (searchParams.toString()) {
      setSearchParams({});
    }
  };

  const toggleSort = (field) => {
    setSortBy((prev) => {
      if (field === 'date') return prev === 'date_desc' ? 'date_asc' : 'date_desc';
      if (field === 'amount') return prev === 'amount_desc' ? 'amount_asc' : 'amount_desc';
      if (field === 'title') return prev === 'title_asc' ? 'title_desc' : 'title_asc';
      if (field === 'category') return prev === 'category_asc' ? 'date_desc' : 'category_asc';
      return 'date_desc';
    });
  };

  const renderSortIcon = (field) => {
    if (field === 'date' && sortBy === 'date_desc') return <ArrowDown className="h-3.5 w-3.5 text-indigo-600" />;
    if (field === 'date' && sortBy === 'date_asc') return <ArrowUp className="h-3.5 w-3.5 text-indigo-600" />;
    if (field === 'amount' && sortBy === 'amount_desc') return <ArrowDown className="h-3.5 w-3.5 text-indigo-600" />;
    if (field === 'amount' && sortBy === 'amount_asc') return <ArrowUp className="h-3.5 w-3.5 text-indigo-600" />;
    if (field === 'title' && sortBy === 'title_asc') return <ArrowUp className="h-3.5 w-3.5 text-indigo-600" />;
    if (field === 'title' && sortBy === 'title_desc') return <ArrowDown className="h-3.5 w-3.5 text-indigo-600" />;
    if (field === 'category' && sortBy === 'category_asc') return <ArrowUp className="h-3.5 w-3.5 text-indigo-600" />;
    return <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />;
  };

  const pageIds = pagedRows.map((r) => r.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const toggleSelectAllPage = () => {
    if (allPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleExport = () => {
    if (filtered.length === 0) {
      toast.warning('No transactions match the current filters to export.');
      return;
    }
    exportTransactionsToCsv(filtered, settings.currency, 'ledgerly-filtered');
    toast.success(
      `Exported ${filtered.length} transaction${filtered.length > 1 ? 's' : ''} to CSV.`,
      'Export complete'
    );
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteTransaction(deleteTarget.id);
    setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
    toast.success(`Deleted "${deleteTarget.title}".`, 'Transaction deleted');
    setDeleteTarget(null);
  };

  const handleConfirmBulkDelete = () => {
    if (selectedIds.length === 0) return;
    const count = selectedIds.length;
    bulkDeleteTransactions(selectedIds);
    setSelectedIds([]);
    toast.success(`Deleted ${count} selected transaction${count > 1 ? 's' : ''}.`, 'Bulk delete complete');
  };

  return (
    <div className="space-y-5">
      {/* Top view switcher: All Transactions | Recurring Rules */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex w-fit rounded-xl border border-slate-200/80 bg-white p-1 shadow-xs dark:border-slate-700/80 dark:bg-[#111827]">
          <button
            type="button"
            onClick={() => setActiveTab('ledger')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
              activeTab === 'ledger'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <ReceiptText className="h-3.5 w-3.5" />
            All Transactions ({transactions.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('recurring')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
              activeTab === 'recurring'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Repeat className="h-3.5 w-3.5" />
            Recurring ({recurringRules.length})
          </button>
        </div>

        {activeTab === 'ledger' && duplicateIdSet.size > 0 && (
          <button
            type="button"
            onClick={() => setOnlyDuplicates((d) => !d)}
            className={`inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
              onlyDuplicates
                ? 'border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-500/50 dark:bg-amber-500/20 dark:text-amber-200'
                : 'border-amber-200 bg-amber-50/80 text-amber-800 hover:bg-amber-100/80 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            {onlyDuplicates
              ? 'Showing Potential Duplicates'
              : `${duplicateIdSet.size} Potential Duplicate${duplicateIdSet.size > 1 ? 's' : ''}`}
          </button>
        )}
      </div>

      {activeTab === 'recurring' ? (
        <RecurringSection />
      ) : (
        <>
          {/* Summary metrics strip */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="fintech-card px-4 py-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Matching Records
              </p>
              <p className="tabular-nums mt-1 text-xl font-bold text-slate-900 dark:text-white">
                {summary.count}
                <span className="ml-1.5 text-xs font-normal text-slate-400">
                  of {transactions.length}
                </span>
              </p>
            </div>
            <div className="fintech-card px-4 py-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600/80 dark:text-emerald-400/80">
                Filtered Income
              </p>
              <p className="tabular-nums mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
                +{formatCurrency(summary.income, settings.currency)}
              </p>
            </div>
            <div className="fintech-card px-4 py-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-600/80 dark:text-rose-400/80">
                Filtered Expenses
              </p>
              <p className="tabular-nums mt-1 text-xl font-bold text-rose-600 dark:text-rose-400">
                -{formatCurrency(summary.expenses, settings.currency)}
              </p>
            </div>
            <div className="fintech-card px-4 py-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600/80 dark:text-indigo-400/80">
                Net Cash Flow
              </p>
              <p
                className={`tabular-nums mt-1 text-xl font-bold ${
                  summary.net >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {summary.net >= 0 ? '+' : ''}
                {formatCurrency(summary.net, settings.currency)}
              </p>
            </div>
          </div>

          {/* Filters Toolbar */}
          <section className="fintech-card space-y-3.5 p-4 sm:p-5">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              {/* Advanced multi-term Search */}
              <div className="relative flex-1 xl:max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title, category, notes, amount, date..."
                  className="input-field pl-10"
                  aria-label="Search transactions"
                />
              </div>

              {/* Type Segmented Control + Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'income', label: 'Income' },
                    { id: 'expense', label: 'Expense' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setType(opt.id)}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                        type === opt.id
                          ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-400'
                          : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setImportModalOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100/80 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Import CSV
                </button>

                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>

                <button
                  type="button"
                  onClick={() => openAddTransaction('expense')}
                  className="btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                  New Entry
                </button>
              </div>
            </div>

            {/* Dropdown filter row */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-field cursor-pointer py-2 text-xs"
                aria-label="Filter by category"
              >
                <option value="all">All Categories</option>
                <optgroup label="Expense Categories">
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Income Categories">
                  {INCOME_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </optgroup>
              </select>

              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="input-field cursor-pointer py-2 text-xs"
                aria-label="Filter by payment method"
              >
                <option value="all">All Payment Methods</option>
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>

              <select
                value={datePreset}
                onChange={(e) => setDatePreset(e.target.value)}
                className="input-field cursor-pointer py-2 text-xs"
                aria-label="Filter by date range"
              >
                {DATE_PRESETS.map((dp) => (
                  <option key={dp.id} value={dp.id}>
                    {dp.label}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-2">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="input-field flex-1 cursor-pointer py-2 text-xs"
                  aria-label="Sort transactions"
                >
                  <option value="date_desc">Sort: Date (Newest)</option>
                  <option value="date_asc">Sort: Date (Oldest)</option>
                  <option value="amount_desc">Sort: Amount (High → Low)</option>
                  <option value="amount_asc">Sort: Amount (Low → High)</option>
                  <option value="title_asc">Sort: Title (A → Z)</option>
                  <option value="title_desc">Sort: Title (Z → A)</option>
                  <option value="category_asc">Sort: Category (A → Z)</option>
                </select>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    title="Reset all filters"
                    className="inline-flex h-[34px] w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    aria-label="Reset filters"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Custom Date Range inputs */}
            {datePreset === 'custom' && (
              <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 dark:border-slate-800 sm:max-w-md sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    From Date
                  </label>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="input-field py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    To Date
                  </label>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="input-field py-2 text-xs"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Bulk action bar */}
          {selectedIds.length > 0 && (
            <div className="animate-fade-in flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/90 px-4 py-3 text-xs dark:border-indigo-500/30 dark:bg-indigo-500/15">
              <span className="font-semibold text-indigo-900 dark:text-indigo-200">
                {selectedIds.length} transaction{selectedIds.length > 1 ? 's' : ''} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="cursor-pointer rounded-lg border border-indigo-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Clear Selection
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Selected
                </button>
              </div>
            </div>
          )}

          {/* Transactions Table / Mobile Cards */}
          <section className="fintech-card overflow-hidden">
            {pagedRows.length === 0 ? (
              <EmptyState
                icon={ReceiptText}
                title={transactions.length === 0 ? 'No transactions recorded yet' : 'No matching transactions'}
                description={
                  transactions.length === 0
                    ? 'Add your first transaction or import a CSV spreadsheet to get started.'
                    : 'Try adjusting your search keywords, category, or date range filters.'
                }
                actionLabel={transactions.length === 0 ? 'Add First Transaction' : 'Reset Filters'}
                onAction={transactions.length === 0 ? () => openAddTransaction('expense') : resetFilters}
              />
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                        <th className="w-10 py-3.5 pl-4 pr-2">
                          <input
                            type="checkbox"
                            checked={allPageSelected}
                            onChange={toggleSelectAllPage}
                            className="h-3.5 w-3.5 cursor-pointer rounded border-slate-300 accent-indigo-600"
                            aria-label="Select all transactions on this page"
                          />
                        </th>
                        <th className="px-3 py-3.5">
                          <button
                            type="button"
                            onClick={() => toggleSort('title')}
                            className="inline-flex cursor-pointer items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200"
                          >
                            Transaction {renderSortIcon('title')}
                          </button>
                        </th>
                        <th className="px-3 py-3.5">
                          <button
                            type="button"
                            onClick={() => toggleSort('category')}
                            className="inline-flex cursor-pointer items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200"
                          >
                            Category {renderSortIcon('category')}
                          </button>
                        </th>
                        <th className="px-3 py-3.5">Payment</th>
                        <th className="px-3 py-3.5">
                          <button
                            type="button"
                            onClick={() => toggleSort('date')}
                            className="inline-flex cursor-pointer items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200"
                          >
                            Date {renderSortIcon('date')}
                          </button>
                        </th>
                        <th className="px-3 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => toggleSort('amount')}
                            className="inline-flex cursor-pointer items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200"
                          >
                            Amount {renderSortIcon('amount')}
                          </button>
                        </th>
                        <th className="py-3.5 pl-2 pr-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/75">
                      {pagedRows.map((txn) => {
                        const isDup = duplicateIdSet.has(txn.id);
                        const isChecked = selectedIds.includes(txn.id);
                        return (
                          <tr
                            key={txn.id}
                            className={`group transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40 ${
                              isChecked ? 'bg-indigo-50/40 dark:bg-indigo-500/10' : ''
                            }`}
                          >
                            <td className="py-3.5 pl-4 pr-2">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleSelectRow(txn.id)}
                                className="h-3.5 w-3.5 cursor-pointer rounded border-slate-300 accent-indigo-600"
                                aria-label={`Select ${txn.title}`}
                              />
                            </td>
                            <td className="px-3 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <CategoryIcon category={txn.category} size="md" />
                                <div className="min-w-0 max-w-[205px]">
                                  <div className="flex items-center gap-1.5">
                                    <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                                      {txn.title}
                                    </p>
                                    {txn.recurringRuleId && (
                                      <span
                                        className="inline-flex shrink-0 items-center rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300"
                                        title="Auto-logged recurring transaction"
                                      >
                                        Rec
                                      </span>
                                    )}
                                    {isDup && (
                                      <span
                                        className="inline-flex shrink-0 items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                                        title="Matches another record on date, amount, type, category, and title"
                                      >
                                        Dup
                                      </span>
                                    )}
                                  </div>
                                  {txn.notes && (
                                    <p className="truncate text-xs text-slate-400 dark:text-slate-500">
                                      {txn.notes}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-3.5">
                              <span className="inline-flex whitespace-nowrap items-center rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                {txn.category}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-3 py-3.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                              {txn.paymentMethod}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                              {formatDate(txn.date, 'medium')}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3.5 text-right">
                              <span
                                className={`tabular-nums inline-flex items-center gap-1 font-semibold ${
                                  txn.type === 'income'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                {txn.type === 'income' ? '+' : '-'}
                                {formatCurrency(txn.amount, settings.currency)}
                              </span>
                            </td>
                            <td className="whitespace-nowrap py-3.5 pl-2 pr-4 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditTransaction(txn)}
                                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-400"
                                  title="Edit transaction"
                                  aria-label={`Edit ${txn.title}`}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(txn)}
                                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                                  title="Delete transaction"
                                  aria-label={`Delete ${txn.title}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile stacked cards */}
                <div className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
                  {pagedRows.map((txn) => {
                    const isDup = duplicateIdSet.has(txn.id);
                    return (
                      <div key={txn.id} className="flex items-start justify-between gap-3 p-4">
                        <div className="flex min-w-0 items-start gap-3">
                          <CategoryIcon category={txn.category} size="md" />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                {txn.title}
                              </p>
                              {isDup && (
                                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                                  Dup
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                              {txn.category} · {txn.paymentMethod}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {formatDate(txn.date, 'medium')}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-2">
                          <span
                            className={`tabular-nums text-sm font-bold ${
                              txn.type === 'income'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {txn.type === 'income' ? '+' : '-'}
                            {formatCurrency(txn.amount, settings.currency)}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditTransaction(txn)}
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-400"
                              aria-label={`Edit ${txn.title}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(txn)}
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400"
                              aria-label={`Delete ${txn.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pagination bar */}
                <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/40 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/20 dark:text-slate-400 sm:flex-row">
                  <div className="flex items-center gap-3">
                    <span>
                      Showing{' '}
                      <strong className="text-slate-700 dark:text-slate-200">
                        {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)}
                      </strong>{' '}
                      of{' '}
                      <strong className="text-slate-700 dark:text-slate-200">
                        {filtered.length}
                      </strong>
                    </span>
                    <select
                      value={pageSize}
                      onChange={(e) => setPageSize(Number(e.target.value))}
                      className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      aria-label="Rows per page"
                    >
                      <option value={10}>10 / page</option>
                      <option value={12}>12 / page</option>
                      <option value={25}>25 / page</option>
                      <option value={50}>50 / page</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={safePage <= 1}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      aria-label="Previous page"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="px-2 font-medium text-slate-700 dark:text-slate-200">
                      Page {safePage} of {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={safePage >= totalPages}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      aria-label="Next page"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        </>
      )}

      <CsvImportModal open={importModalOpen} onClose={() => setImportModalOpen(false)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Transaction"
        description={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.title}" (${formatCurrency(deleteTarget.amount, settings.currency)})? This will update all balances and charts.`
            : ''
        }
        confirmLabel="Delete"
      />

      <ConfirmDialog
        open={confirmBulkDelete}
        onClose={() => setConfirmBulkDelete(false)}
        onConfirm={handleConfirmBulkDelete}
        title="Delete Selected Transactions"
        description={`Are you sure you want to permanently delete ${selectedIds.length} selected transaction${selectedIds.length > 1 ? 's' : ''}? This action cannot be undone.`}
        confirmLabel={`Delete ${selectedIds.length} Row${selectedIds.length > 1 ? 's' : ''}`}
      />
    </div>
  );
}
