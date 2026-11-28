import React from 'react';
import {
  Calculator,
  History,
  LogIn,
  LogOut,
  Moon,
  Settings,
  ShoppingBag,
  Sun,
  UserCheck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { AppTab } from '../types/store';

export const HeaderNav: React.FC = () => {
  const {
    user,
    activeTab,
    setActiveTab,
    logout,
    theme,
    toggleTheme,
    isWorkerPortal,
    workerSession,
  } = useStore();

  const allNavItems: { id: AppTab; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    {
      id: AppTab.CATALOG,
      label: 'Catalog',
      shortLabel: 'Catalog',
      icon: <ShoppingBag className="w-5 h-5" />,
    },
    {
      id: AppTab.CALCULATOR,
      label: 'Calculator',
      shortLabel: 'Calc',
      icon: <Calculator className="w-5 h-5" />,
    },
    {
      id: AppTab.HISTORY,
      label: 'Price History',
      shortLabel: 'History',
      icon: <History className="w-5 h-5" />,
    },
    {
      id: AppTab.SETTINGS,
      label: 'Settings',
      shortLabel: 'Settings',
      icon: <Settings className="w-5 h-5" />,
    },
  ];

  const navItems = isWorkerPortal
    ? allNavItems.filter((item) => item.id === AppTab.CATALOG || item.id === AppTab.CALCULATOR)
    : user
    ? allNavItems
    : allNavItems.filter((item) => item.id !== AppTab.HISTORY);

  const mobileColsClass =
    navItems.length === 2 ? 'grid-cols-2' : navItems.length === 3 ? 'grid-cols-3' : 'grid-cols-4';

  return (
    <>
      {/* Desktop & Mobile Top Header */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-[#1d5cd6]/95 via-[#2874F0]/95 to-[#0ea5e9]/95 dark:from-slate-900/95 dark:via-[#0c274a]/95 dark:to-slate-900/95 backdrop-blur-md text-white border-b border-sky-300/30 dark:border-sky-800/40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-12 md:h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab(AppTab.CATALOG)}
            className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer text-left"
          >
            Smart Store
          </button>

          {/* Zone 2: Navigation links (Desktop) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#FFE500] text-white font-semibold'
                      : 'border-transparent text-sky-100 dark:text-slate-300 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Account / Worker Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-white/90 hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Toggle light or dark theme"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {isWorkerPortal ? (
              workerSession && (
                <div className="min-h-[36px] md:min-h-[38px] px-3 py-1.5 rounded-lg bg-white/15 border border-white/25 text-white font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
                  <UserCheck className="w-4 h-4 text-[#FFE500]" />
                  <span className="max-w-[130px] sm:max-w-[180px] truncate">
                    {workerSession.displayName}
                  </span>
                </div>
              )
            ) : user ? (
              <button
                type="button"
                onClick={logout}
                className="btn-flow-glass min-h-[38px] md:min-h-[40px] px-3 md:px-4 py-1.5 rounded-full text-[#1d5cd6] dark:text-sky-200 border border-white/50 dark:border-sky-700/60 font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab(AppTab.SETTINGS)}
                className="btn-flow-glass min-h-[38px] md:min-h-[40px] px-3 md:px-4 py-1.5 rounded-full text-[#1d5cd6] dark:text-sky-200 border border-white/50 dark:border-sky-700/60 font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Admin</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar (Thumb-zone navigation, 60px high) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-t border-sky-200/70 dark:border-sky-800/40 pb-safe"
        aria-label="Mobile navigation"
      >
        <div className={`grid ${mobileColsClass} h-[60px]`}>
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#2874F0] dark:text-blue-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {item.icon}
                <span className="text-[11px] leading-tight whitespace-nowrap">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
