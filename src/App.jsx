import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ErrorBoundary from './components/common/ErrorBoundary';
import AppLayout from './components/layout/AppLayout';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Transactions = lazy(() => import('./pages/Transactions'));
const Budgets = lazy(() => import('./pages/Budgets'));
const Analytics = lazy(() => import('./pages/Analytics'));
const SavingsGoals = lazy(() => import('./pages/SavingsGoals'));
const Settings = lazy(() => import('./pages/Settings'));

function RouteLoader() {
  return (
    <div className="space-y-5 animate-pulse" role="status" aria-label="Loading page">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl border border-slate-200/70 bg-white dark:border-slate-800 dark:bg-[#111827]"
          />
        ))}
      </div>
      <div className="h-72 rounded-2xl border border-slate-200/70 bg-white dark:border-slate-800 dark:bg-[#111827]" />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppLayout>
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/budgets" element={<Budgets />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/goals" element={<SavingsGoals />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AppLayout>
    </ErrorBoundary>
  );
}
