# Ledgerly — Personal Finance & Expense Tracker

A modern, responsive, **frontend-only** personal finance SaaS dashboard built with React, Vite, Tailwind CSS, Recharts, Lucide React, and browser `localStorage`. Designed with a clean Stripe/Linear-inspired interface, Ledgerly runs entirely in the browser with zero backend, zero database, and full local privacy.

## Features

### Core Pages
- **Dashboard (`/`)** — Total Balance, Total Income, Total Expenses, and Total Savings KPI cards; Income vs Expenses chart (`Bar` / `Area` toggle); Expense Breakdown donut chart; Monthly Spending Activity curve (`Daily` / `Cumulative`); Recent Transactions; Budget Watchlist; and Savings Goals snapshots.
- **Transactions (`/transactions`)** — Full CRUD (`Title`, `Amount`, `Type`, `Category`, `Date`, `Payment Method`, `Notes`), inline form validation, multi-term search across title/category/notes/method/amount/date, combined filters, sorting, pagination, bulk selection delete with confirmation, potential duplicate flagging, **Recurring Transactions** tab, **CSV Import** with preview/validation, and safe **CSV Export**.
- **Budgets (`/budgets`)** — Monthly overall budget cap, category-wise budgets, animated spending progress bars, remaining/overspent readouts, Copy Previous Month, unbudgeted spending suggestions, and live overspending/approaching-limit alert banners.
- **Analytics (`/analytics`)** — Timeframe switcher (`3M`, `6M`, `12M`, `YTD`, `All Time`), **Month-over-Month Comparison** with safe zero-baseline handling, data-driven **Financial Insights**, Income vs Expense composed chart, Monthly Expense Analysis with average reference line, ranked Category Breakdown, Payment Method Mix, Weekday vs Weekend comparison, and **Custom Date-Range Reports** with CSV export.
- **Savings Goals (`/goals`)** — Create, edit, and delete savings goals with target amount, current saved, deadline countdown, accent color, category, recommended monthly contribution calculator, `All` / `Active` / `Completed` tabs, and quick **Add Funds / Withdraw** modal.
- **Settings (`/settings`)** — Profile display name, Currency selection (`INR ₹` default, `USD $`, `EUR €`, `GBP £`, `JPY ¥`), Light & Dark theme switcher, full CSV export, Reset Demo Data, Clear Application Data (with confirmation dialogs), and LocalStorage usage breakdown.

### Advanced Capabilities
- **Recurring Transactions** — Daily, weekly, and monthly schedules processed locally when the app opens, with pause/resume, edit, delete, month-end date clamping, and idempotent occurrence keys (`ruleId:YYYY-MM-DD`) so duplicate entries are never generated.
- **CSV Import & Safe Export** — RFC-4180 parser supporting quoted commas, escaped quotes, flexible column aliases, sample template download, row-level validation, duplicate detection, and spreadsheet formula-injection neutralization on export.
- **Duplicate Transaction Detection** — Live non-blocking warnings when entering a potential duplicate in the Add/Edit modal, duplicate badges + filter chip in Transactions, and duplicate checks during CSV import.
- **Data Reliability & Precision** — Minor-unit (`×100`) integer arithmetic to avoid floating-point drift, schema validation/recovery for malformed `localStorage` entries, `ErrorBoundary` fallback, and timer cleanup.
- **Accessibility & Motion** — Keyboard shortcuts (`N` to quick-add transaction, `Esc` to close modals/drawer) and `@media (prefers-reduced-motion: reduce)` support.

## Tech Stack

- **React 19** + **React Router v7**
- **Vite 8** (lazy-loaded routes + split `vendor-react`, `vendor-recharts`, and `vendor-icons` chunks — zero build warnings)
- **Tailwind CSS v4**
- **Recharts** (responsive interactive charts)
- **Lucide React** (icons)
- **Browser APIs**: `localStorage`, `FileReader`, `Blob`

## Project Structure

```text
src/
├── components/
│   ├── analytics/          # MonthComparisonCard, CustomReportCard
│   ├── common/             # StatCard, Modal, ConfirmDialog, ErrorBoundary, etc.
│   ├── layout/             # AppLayout, Sidebar, Topbar
│   ├── modals/             # TransactionModal, RecurringModal, CsvImportModal, BudgetModal, GoalModal
│   └── transactions/       # RecurringSection
├── context/                # AppContext (LocalStorage state), ToastContext
├── data/                   # categories.js, demoData.js
├── pages/                  # Dashboard, Transactions, Budgets, Analytics, SavingsGoals, Settings
├── utils/                  # analytics.js, csv.js, formatters.js, recurring.js, storage.js, validation.js
├── App.jsx
├── index.css
└── main.jsx
```

## LocalStorage Keys

All data is persisted locally inside your browser and never leaves your device:

| Key | Contents |
| --- | --- |
| `ledgerly_transactions_v1` | All income & expense transactions |
| `ledgerly_budgets_v1` | Default and per-month overall & category budgets |
| `ledgerly_goals_v1` | Savings goals and progress |
| `ledgerly_recurring_v1` | Recurring transaction schedules (additive key) |
| `ledgerly_settings_v1` | Currency, theme (`light`/`dark`), and profile name |
| `ledgerly_initialized_v1` | Tracks initial demo seeding so cleared data stays cleared |

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production (zero warnings; code-split entry shell ~74 kB raw / ~23 kB gzip)
npm run build

# Preview production build locally
npm run preview
```

## Screenshots

Add screenshots captured from your local build inside a `docs/` folder (e.g. Dashboard Light/Dark, Transactions, Budgets, Analytics, Savings Goals, Settings) and link them here for your GitHub portfolio.

## Deployment (Vercel)

This project includes a `vercel.json` SPA rewrite so refreshing or visiting routes like `/transactions` or `/analytics` directly works out of the box.

1. Push the repository to GitHub (`.gitignore` excludes `node_modules/`, `dist/`, `.env*`, and backups).
2. Import the repository in [Vercel](https://vercel.com/).
3. Vercel auto-detects **Vite** (`npm run build` → output directory `dist`).
4. Click **Deploy**.
