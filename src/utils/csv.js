import {
  buildDuplicateSignature,
  normalizeDateInput,
  parseCsvAmount,
  resolveCategory,
  resolvePaymentMethod,
} from './validation';

/**
 * RFC-4180 compliant CSV parser supporting quoted commas, escaped quotes (""),
 * CRLF/LF newlines, and embedded newlines inside quoted fields.
 */
export function parseCsvText(rawText) {
  const text = String(rawText || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  // Drop completely empty trailing lines
  return rows.filter((r) => r.some((c) => String(c || '').trim() !== ''));
}

const COLUMN_ALIASES = {
  title: ['title', 'description', 'name', 'merchant', 'payee', 'narration', 'particulars', 'transaction', 'details', 'memo'],
  amount: ['amount', 'value', 'total', 'price', 'cost', 'debit/credit', 'inr', 'usd', 'sum'],
  type: ['type', 'transaction type', 'txn type', 'kind', 'flow', 'dr/cr', 'direction'],
  category: ['category', 'group', 'tag', 'label', 'expense category', 'class'],
  date: ['date', 'transaction date', 'txn date', 'value date', 'posted date', 'day', 'time'],
  paymentMethod: ['payment method', 'payment', 'method', 'account', 'mode', 'channel', 'paid via', 'card'],
  notes: ['notes', 'note', 'remarks', 'comment', 'comments', 'reference', 'ref'],
};

function normalizeHeader(h) {
  return String(h || '')
    .trim()
    .toLowerCase()
    .replace(/\([^)]*\)/g, '') // Strip "(INR)" etc.
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectColumnMapping(headers) {
  const mapping = {
    title: -1,
    amount: -1,
    type: -1,
    category: -1,
    date: -1,
    paymentMethod: -1,
    notes: -1,
  };

  headers.forEach((rawHeader, idx) => {
    const clean = normalizeHeader(rawHeader);
    if (!clean) return;

    for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
      if (mapping[field] !== -1) continue;
      if (aliases.includes(clean)) {
        mapping[field] = idx;
        break;
      }
    }
  });

  // Secondary fuzzy pass for headers like "amount inr" or "payment mode"
  headers.forEach((rawHeader, idx) => {
    const clean = normalizeHeader(rawHeader);
    if (!clean) return;
    if (Object.values(mapping).includes(idx)) return;

    for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
      if (mapping[field] !== -1) continue;
      if (aliases.some((alias) => clean.includes(alias))) {
        mapping[field] = idx;
        break;
      }
    }
  });

  return mapping;
}

function parseTransactionType(rawType, amountWasNegative) {
  const t = String(rawType || '').trim().toLowerCase();
  if (['income', 'credit', 'cr', 'deposit', 'inflow', 'in', 'salary', 'refund'].includes(t)) {
    return { type: 'income', valid: true };
  }
  if (['expense', 'debit', 'dr', 'withdrawal', 'outflow', 'out', 'spent', 'purchase', 'payment'].includes(t)) {
    return { type: 'expense', valid: true };
  }
  if (!t) {
    return { type: amountWasNegative ? 'expense' : 'expense', valid: true, inferred: true };
  }
  return { type: null, valid: false };
}

/**
 * Parses and validates CSV text against existing transactions for duplicates.
 */
export function parseAndValidateCsv(rawText, existingTransactions = []) {
  const rows = parseCsvText(rawText);
  if (rows.length === 0) {
    return {
      headers: [],
      mapping: {},
      rows: [],
      fileError: 'The uploaded CSV file is empty.',
      summary: { total: 0, valid: 0, invalid: 0, duplicates: 0 },
    };
  }

  if (rows.length === 1) {
    return {
      headers: rows[0],
      mapping: detectColumnMapping(rows[0]),
      rows: [],
      fileError: 'The CSV contains only headers and no transaction rows.',
      summary: { total: 0, valid: 0, invalid: 0, duplicates: 0 },
    };
  }

  const headers = rows[0].map((h) => String(h || '').trim());
  const mapping = detectColumnMapping(headers);
  const missingColumns = [];
  if (mapping.title === -1) missingColumns.push('Title / Description');
  if (mapping.amount === -1) missingColumns.push('Amount');
  if (mapping.date === -1) missingColumns.push('Date');

  if (missingColumns.length > 0) {
    return {
      headers,
      mapping,
      rows: [],
      fileError: `Missing required column(s): ${missingColumns.join(', ')}. Include headers like Date, Title, Type, Category, Amount, Payment Method, Notes.`,
      summary: { total: 0, valid: 0, invalid: 0, duplicates: 0 },
    };
  }

  const existingSigs = new Set(existingTransactions.map((t) => buildDuplicateSignature(t)));
  const seenInCsvSigs = new Map();

  const parsedRows = rows.slice(1).map((cells, idx) => {
    const rowNumber = idx + 2; // 1-indexed including header
    const errors = [];
    const warnings = [];

    const rawTitle = mapping.title !== -1 ? String(cells[mapping.title] || '').trim() : '';
    const rawAmount = mapping.amount !== -1 ? cells[mapping.amount] : '';
    const rawType = mapping.type !== -1 ? cells[mapping.type] : '';
    const rawCategory = mapping.category !== -1 ? cells[mapping.category] : '';
    const rawDate = mapping.date !== -1 ? cells[mapping.date] : '';
    const rawMethod = mapping.paymentMethod !== -1 ? cells[mapping.paymentMethod] : '';
    const rawNotes = mapping.notes !== -1 ? String(cells[mapping.notes] || '').trim() : '';

    if (cells.length < 2) {
      errors.push('Malformed row with insufficient columns.');
    }

    if (!rawTitle) {
      errors.push('Missing title.');
    } else if (rawTitle.length < 2) {
      errors.push('Title too short (min 2 chars).');
    }

    const amtResult = parseCsvAmount(rawAmount);
    if (!amtResult.valid) {
      errors.push(`Invalid amount "${String(rawAmount ?? '').trim()}".`);
    }

    const typeResult = parseTransactionType(rawType, amtResult.wasNegative);
    if (!typeResult.valid) {
      errors.push(`Invalid type "${String(rawType ?? '').trim()}" (use income/expense).`);
    } else if (typeResult.inferred) {
      warnings.push('Type defaulted to expense.');
    }

    const normalizedDate = normalizeDateInput(rawDate);
    if (!normalizedDate) {
      errors.push(`Invalid date "${String(rawDate ?? '').trim()}".`);
    }

    const finalType = typeResult.type || 'expense';
    const catResult = resolveCategory(rawCategory, finalType);
    const fallbackCat = finalType === 'income' ? 'Other Income' : 'Other Expense';
    const finalCategory = catResult.category || fallbackCat;

    if (rawCategory && !catResult.matched) {
      warnings.push(`Unknown category "${rawCategory}" mapped to "${fallbackCat}".`);
    } else if (!rawCategory) {
      warnings.push(`Missing category mapped to "${fallbackCat}".`);
    }

    const paymentMethod = resolvePaymentMethod(rawMethod);

    const record = {
      title: rawTitle.slice(0, 120),
      amount: amtResult.value,
      type: finalType,
      category: finalCategory,
      date: normalizedDate || '',
      paymentMethod,
      notes: rawNotes.slice(0, 500),
    };

    const isValid = errors.length === 0;
    let duplicateReason = null;

    if (isValid) {
      const sig = buildDuplicateSignature(record);
      if (existingSigs.has(sig)) {
        duplicateReason = 'Matches an existing transaction';
      } else if (seenInCsvSigs.has(sig)) {
        duplicateReason = `Duplicate of CSV row #${seenInCsvSigs.get(sig)}`;
      } else {
        seenInCsvSigs.set(sig, rowNumber);
      }
    }

    return {
      rowKey: `csv_row_${rowNumber}`,
      rowNumber,
      record,
      isValid,
      isDuplicate: Boolean(duplicateReason),
      duplicateReason,
      errors,
      warnings,
      // Default selection: include valid non-duplicates; skip invalid & duplicates unless user opts in
      selected: isValid && !duplicateReason,
    };
  });

  return {
    headers,
    mapping,
    rows: parsedRows,
    fileError: null,
    summary: {
      total: parsedRows.length,
      valid: parsedRows.filter((r) => r.isValid).length,
      invalid: parsedRows.filter((r) => !r.isValid).length,
      duplicates: parsedRows.filter((r) => r.isDuplicate).length,
    },
  };
}

export function generateSampleCsvTemplate() {
  return [
    'Date,Title,Type,Category,Amount,Payment Method,Notes',
    '2026-12-18,Sample Coffee Shop,expense,Food & Dining,350,UPI,Morning espresso',
    '2026-12-19,Sample Freelance Milestone,income,Freelance,15000,Bank Transfer,Client UI project',
    '2026-12-20,Sample Metro Recharge,expense,Transportation,500,Digital Wallet,Monthly pass',
  ].join('\r\n');
}
