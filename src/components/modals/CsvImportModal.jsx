import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import Modal from '../common/Modal';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { generateSampleCsvTemplate, parseAndValidateCsv } from '../../utils/csv';
import { downloadTextFile, formatCurrency, formatDate } from '../../utils/formatters';

export default function CsvImportModal({ open, onClose }) {
  const { transactions, settings, importTransactions } = useApp();
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [fileName, setFileName] = useState('');
  const [parsed, setParsed] = useState(null);
  const [rowsState, setRowsState] = useState([]);
  const [dragActive, setDragActive] = useState(false);

  const reset = () => {
    setFileName('');
    setParsed(null);
    setRowsState([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const processFile = (file) => {
    if (!file) return;
    if (!/\.csv$/i.test(file.name) && file.type && !file.type.includes('csv') && !file.type.includes('text')) {
      setParsed({
        fileError: 'Please upload a valid .csv file.',
        rows: [],
        headers: [],
        summary: { total: 0, valid: 0, invalid: 0, duplicates: 0 },
      });
      setRowsState([]);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setParsed({
        fileError: 'File is too large (max 5 MB supported in browser).',
        rows: [],
        headers: [],
        summary: { total: 0, valid: 0, invalid: 0, duplicates: 0 },
      });
      setRowsState([]);
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = parseAndValidateCsv(String(e.target?.result || ''), transactions);
      setParsed(result);
      setRowsState(result.rows || []);
    };
    reader.onerror = () => {
      setParsed({
        fileError: 'Failed to read file contents. Please try another CSV file.',
        rows: [],
        headers: [],
        summary: { total: 0, valid: 0, invalid: 0, duplicates: 0 },
      });
    };
    reader.readAsText(file, 'UTF-8');
  };

  const selectedRows = useMemo(
    () => rowsState.filter((r) => r.selected && r.isValid),
    [rowsState]
  );

  const toggleRow = (rowKey) => {
    setRowsState((prev) =>
      prev.map((r) => (r.rowKey === rowKey && r.isValid ? { ...r, selected: !r.selected } : r))
    );
  };

  const selectCleanOnly = () => {
    setRowsState((prev) =>
      prev.map((r) => ({ ...r, selected: r.isValid && !r.isDuplicate }))
    );
  };

  const includeAllValid = () => {
    setRowsState((prev) =>
      prev.map((r) => ({ ...r, selected: r.isValid }))
    );
  };

  const handleConfirmImport = () => {
    if (selectedRows.length === 0) return;
    const count = importTransactions(selectedRows.map((r) => r.record));
    const skipped = rowsState.length - count;
    toast.success(
      `Imported ${count} transaction${count > 1 ? 's' : ''}${skipped > 0 ? ` (${skipped} skipped)` : ''}. Existing records were preserved.`,
      'CSV import complete'
    );
    handleClose();
  };

  const handleDownloadSample = () => {
    downloadTextFile(generateSampleCsvTemplate(), 'ledgerly-sample-import.csv');
    toast.info('Downloaded sample CSV import template.', 'Template ready');
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Import Transactions from CSV"
      subtitle="Upload a CSV spreadsheet to preview, validate rows, and flag duplicates before importing."
      maxWidth="max-w-4xl"
    >
      <div className="space-y-4">
        {/* Dropzone + Template */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            processFile(e.dataTransfer?.files?.[0]);
          }}
          className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
            dragActive
              ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/10'
              : 'border-slate-200 bg-slate-50/60 dark:border-slate-700 dark:bg-slate-800/35'
          }`}
        >
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {fileName ? `Loaded: ${fileName}` : 'Drop a CSV file here or browse'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Supports Date, Title/Description, Type, Category, Amount, Payment Method, Notes
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => processFile(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              <Upload className="h-3.5 w-3.5" />
              {fileName ? 'Choose Another File' : 'Select CSV File'}
            </button>
            <button
              type="button"
              onClick={handleDownloadSample}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" />
              Download Sample
            </button>
          </div>
        </div>

        {/* File-level error */}
        {parsed?.fileError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{parsed.fileError}</span>
          </div>
        )}

        {/* Validation Summary & Preview Table */}
        {parsed && !parsed.fileError && rowsState.length > 0 && (
          <>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {parsed.summary.total} Rows
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {parsed.summary.valid} Valid
                </span>
                {parsed.summary.duplicates > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {parsed.summary.duplicates} Duplicate{parsed.summary.duplicates > 1 ? 's' : ''}
                  </span>
                )}
                {parsed.summary.invalid > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {parsed.summary.invalid} Invalid
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={selectCleanOnly}
                  className="cursor-pointer font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Skip duplicates
                </button>
                <span className="text-slate-300 dark:text-slate-700">|</span>
                <button
                  type="button"
                  onClick={includeAllValid}
                  className="cursor-pointer font-semibold text-slate-600 hover:underline dark:text-slate-300"
                >
                  Include all valid
                </button>
              </div>
            </div>

            <div className="max-h-[40vh] overflow-auto rounded-xl border border-slate-200 dark:border-slate-700/80">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="w-10 px-3 py-2.5 text-center">Import</th>
                    <th className="px-3 py-2.5">#</th>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Title</th>
                    <th className="px-3 py-2.5">Category</th>
                    <th className="px-3 py-2.5 text-right">Amount</th>
                    <th className="px-3 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rowsState.map((r) => (
                    <tr
                      key={r.rowKey}
                      className={
                        !r.isValid
                          ? 'bg-rose-50/50 dark:bg-rose-500/5'
                          : r.isDuplicate
                            ? 'bg-amber-50/40 dark:bg-amber-500/5'
                            : ''
                      }
                    >
                      <td className="px-3 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={r.selected}
                          disabled={!r.isValid}
                          onChange={() => toggleRow(r.rowKey)}
                          className="h-3.5 w-3.5 cursor-pointer rounded border-slate-300 accent-indigo-600 disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={`Select row ${r.rowNumber}`}
                        />
                      </td>
                      <td className="tabular-nums px-3 py-2 text-slate-400">{r.rowNumber}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-600 dark:text-slate-300">
                        {r.record.date ? formatDate(r.record.date, 'short') : '—'}
                      </td>
                      <td className="max-w-[180px] truncate px-3 py-2 font-medium text-slate-900 dark:text-slate-100">
                        {r.record.title || '—'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-slate-500 dark:text-slate-400">
                        {r.record.category}
                      </td>
                      <td
                        className={`tabular-nums whitespace-nowrap px-3 py-2 text-right font-semibold ${
                          !r.isValid
                            ? 'text-rose-500'
                            : r.record.type === 'income'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {r.record.amount > 0
                          ? `${r.record.type === 'income' ? '+' : '-'}${formatCurrency(r.record.amount, settings.currency)}`
                          : 'Invalid'}
                      </td>
                      <td className="px-3 py-2">
                        {!r.isValid ? (
                          <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                            {r.errors.join(' ')}
                          </span>
                        ) : r.isDuplicate ? (
                          <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            {r.duplicateReason}
                          </span>
                        ) : r.warnings.length > 0 ? (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            OK · {r.warnings[0]}
                          </span>
                        ) : (
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">Ready</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {selectedRows.length > 0
              ? `Ready to import ${selectedRows.length} validated transaction${selectedRows.length > 1 ? 's' : ''}. Existing data will not be overwritten.`
              : 'Select valid rows above to proceed.'}
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedRows.length === 0}
              onClick={handleConfirmImport}
              className="btn-primary cursor-pointer rounded-xl px-5 py-2 text-sm font-semibold"
            >
              Import {selectedRows.length > 0 ? `${selectedRows.length} Row${selectedRows.length > 1 ? 's' : ''}` : ''}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
