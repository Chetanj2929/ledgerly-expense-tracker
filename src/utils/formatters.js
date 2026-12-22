import { getCurrencyMeta } from '../data/categories';
import { roundMoney } from './validation';

export function formatCurrency(amount, currencyCode = 'INR', options = {}) {
  const meta = getCurrencyMeta(currencyCode);
  const safeVal = Number.isFinite(Number(amount)) ? roundMoney(amount) : 0;
  const hasCents = Math.abs(safeVal % 1) > 0.001;
  const minDecimals = options.showDecimals ? 2 : 0;
  const maxDecimals = options.showDecimals ? 2 : hasCents ? 2 : 0;

  try {
    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency: meta.code,
      minimumFractionDigits: meta.code === 'JPY' ? 0 : minDecimals,
      maximumFractionDigits: meta.code === 'JPY' ? 0 : maxDecimals,
    }).format(safeVal);
  } catch {
    return `${meta.symbol}${safeVal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  }
}

export function formatCompactCurrency(amount, currencyCode = 'INR') {
  const meta = getCurrencyMeta(currencyCode);
  const safeVal = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  const abs = Math.abs(safeVal);
  const sign = safeVal < 0 ? '-' : '';

  if (currencyCode === 'INR') {
    if (abs >= 1e7) return `${sign}${meta.symbol}${(abs / 1e7).toFixed(abs >= 1e8 ? 0 : 1)}Cr`;
    if (abs >= 1e5) return `${sign}${meta.symbol}${(abs / 1e5).toFixed(abs >= 1e6 ? 0 : 1)}L`;
    if (abs >= 1e3) return `${sign}${meta.symbol}${(abs / 1e3).toFixed(abs >= 1e4 ? 0 : 1)}k`;
    return `${sign}${meta.symbol}${Math.round(abs)}`;
  }

  if (abs >= 1e6) return `${sign}${meta.symbol}${(abs / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${sign}${meta.symbol}${(abs / 1e3).toFixed(abs >= 1e4 ? 0 : 1)}k`;
  return `${sign}${meta.symbol}${Math.round(abs)}`;
}

export function formatPercent(value, decimals = 1) {
  const safe = Number.isFinite(Number(value)) ? Number(value) : 0;
  return `${safe.toFixed(decimals)}%`;
}

export function getTodayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getMonthKey(dateInput = new Date()) {
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}/.test(dateInput)) {
    return dateInput.slice(0, 7);
  }
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonthKey(monthKey, delta) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey, style = 'long') {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return '';
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', {
    month: style === 'short' ? 'short' : 'long',
    year: style === 'short' ? '2-digit' : 'numeric',
  });
}

export function formatDate(isoDate, style = 'medium') {
  if (!isoDate) return '—';
  const parts = isoDate.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (style === 'short') {
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  }
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function daysUntil(isoDate) {
  if (!isoDate) return 0;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const diffMs = target.getTime() - today.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function getDaysInMonth(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

/**
 * Escapes a CSV cell per RFC-4180 and neutralizes spreadsheet formula injection
 * (=, +, -, @, tab, CR) on text fields while keeping pure numeric strings intact.
 */
export function escapeCsvCell(value, { isNumeric = false } = {}) {
  let str = String(value ?? '');
  if (!isNumeric && str.length > 0 && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadTextFile(content, filename, mimeType = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportTransactionsToCsv(
  transactions,
  currencyCode = 'INR',
  filenamePrefix = 'ledgerly-transactions'
) {
  const headers = ['ID', 'Date', 'Title', 'Type', 'Category', `Amount (${currencyCode})`, 'Payment Method', 'Notes'];
  const sorted = [...transactions].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const rows = sorted.map((t) => [
    escapeCsvCell(t.id),
    escapeCsvCell(t.date),
    escapeCsvCell(t.title),
    escapeCsvCell(t.type),
    escapeCsvCell(t.category),
    escapeCsvCell(roundMoney(t.amount).toFixed(2), { isNumeric: true }),
    escapeCsvCell(t.paymentMethod || ''),
    escapeCsvCell(t.notes || ''),
  ]);

  const csvContent =
    '\uFEFF' +
    [headers.map((h) => escapeCsvCell(h)).join(','), ...rows.map((r) => r.join(','))].join('\r\n');

  downloadTextFile(csvContent, `${filenamePrefix}-${getTodayISO()}.csv`);
}
