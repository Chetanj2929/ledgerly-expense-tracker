import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import TransactionModal from '../modals/TransactionModal';
import ToastContainer from '../common/ToastContainer';
import { useApp } from '../../context/AppContext';

export default function AppLayout({ children }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const { openAddTransaction, storageError } = useApp();

  // Scroll to top & close drawer when route changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setMobileMenuOpen(false);
  }, [pathname]);

  // Keyboard shortcuts: Escape closes mobile drawer, "n" opens quick-add
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
        return;
      }
      if (e.key.toLowerCase() !== 'n' || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (['input', 'textarea', 'select', 'button'].includes(tag)) return;
      if (document.activeElement?.isContentEditable) return;
      e.preventDefault();
      openAddTransaction('expense');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openAddTransaction, mobileMenuOpen]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B0F19] dark:text-slate-100">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div
        className={`flex min-h-screen flex-col transition-[padding-left] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:pl-[78px]' : 'lg:pl-64'
        }`}
      >
        <Topbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        {storageError && (
          <div className="mx-4 mt-4 flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200 sm:mx-6 lg:mx-8">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{storageError}</span>
          </div>
        )}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          <div key={pathname} className="animate-page-in">
            {children}
          </div>
        </main>
        <footer className="border-t border-slate-200/60 px-4 py-4 text-center text-xs text-slate-400 dark:border-slate-800/60 dark:text-slate-500 sm:flex sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>Ledgerly Personal Finance · Stored privately in your browser</span>
          <span className="mt-1 block sm:mt-0">Tip: Press <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">N</kbd> anytime to add a transaction</span>
        </footer>
      </div>

      <TransactionModal />
      <ToastContainer />
    </div>
  );
}
