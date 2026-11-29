import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  Eraser,
  ExternalLink,
  FolderKanban,
  IndianRupee,
  KeyRound,
  Lock,
  LogOut,
  PackagePlus,
  PackageX,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { clearAllPriceHistory } from '../../services/storeService';
import { AdminSettingsSection } from '../../types/store';
import { CategoryManager } from './CategoryManager';
import { DeleteItemsManager } from './DeleteItemsManager';
import { OutOfStockManager } from './OutOfStockManager';
import { PasscodeChanger } from './PasscodeChanger';
import { PasscodeGate } from './PasscodeGate';
import { PriceChanger } from './PriceChanger';
import { ProductManager } from './ProductManager';
import { WorkerManager } from './WorkerManager';

const GoogleGMark: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.19 14.97 0 12 0 7.31 0 3.26 2.69 1.29 6.61l3.67 2.85C5.83 6.86 8.67 5 12 5Z"
    />
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-1.99 3.72-4.93 3.72-8.69Z"
    />
    <path
      fill="#FBBC05"
      d="M4.96 14.54A7.12 7.12 0 0 1 4.58 12c0-.88.15-1.73.38-2.54L1.29 6.61A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l3.67-2.85Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.7-2.87c-1.08.72-2.45 1.16-4.23 1.16-3.33 0-6.17-1.86-7.04-4.46l-3.67 2.85C3.26 21.31 7.31 24 12 24Z"
    />
  </svg>
);

export const AdminSettingsPage: React.FC = () => {
  const {
    user,
    isAdmin,
    adminUnlockToken,
    setAdminUnlockToken,
    authError,
    clearAuthError,
    canUseRedirectAuth,
    signInWithGoogle,
    signInWithGoogleRedirect,
    logout,
    categories,
    products,
    priceHistory,
    workers,
    pushToast,
  } = useStore();

  const [section, setSection] = useState<AdminSettingsSection>(AdminSettingsSection.MENU);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const handleAdminSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  const handleRedirectSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      await signInWithGoogleRedirect();
    } finally {
      setSigningIn(false);
    }
  };

  const handleSwitchAccount = async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      await logout();
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-8 sm:py-12">
        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-[85%] h-8 rounded-full bg-blue-600/20 dark:bg-sky-500/15 blur-md"
          />
          <div className="clay-stage-card rounded-[2.5rem] p-7 sm:p-8 text-center space-y-5 relative">
            <div className="w-16 h-16 rounded-3xl clay-puck-blue flex items-center justify-center mx-auto">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2563EB] dark:text-sky-300">
                Admin Sign In
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Sign in with the store owner Google account to manage categories, items, prices, and worker links.
              </p>
            </div>

            {authError && (
              <div className="clay-inset rounded-2xl p-3.5 text-left border border-rose-200 dark:border-rose-900/60 bg-rose-50/90 dark:bg-rose-950/40 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300 leading-relaxed">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={clearAuthError}
                    className="text-rose-500 hover:text-rose-700 p-0.5 cursor-pointer"
                    aria-label="Dismiss error"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={signingIn}
                onClick={handleAdminSignIn}
                className="btn-flow-water w-full min-h-[52px] px-6 rounded-full font-display font-bold text-base inline-flex items-center justify-center gap-3 disabled:opacity-60 cursor-pointer"
              >
                <span className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-xs">
                  <GoogleGMark />
                </span>
                <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
                <ArrowRight className="w-5 h-5" />
              </button>

              {canUseRedirectAuth ? (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handleRedirectSignIn}
                  className="clay-puck-white w-full min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#2563EB] dark:text-sky-400" />
                  <span>Sign in with Redirect (if popup blocked)</span>
                </button>
              ) : (
                <a
                  href="/?tab=settings"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="clay-puck-white w-full min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-2"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#2563EB] dark:text-sky-400" />
                  <span>Open in Full Tab if Google popup is blocked</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Non-admin guard
  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="clay-stage-card rounded-[2.5rem] p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl clay-puck-rose flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
            Admin Access Required
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Only the store administrator can open Settings.
          </p>
          {user.email && (
            <p className="clay-inset rounded-xl px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 break-all">
              Signed in as: <strong>{user.email}</strong>
            </p>
          )}
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
            <button
              type="button"
              disabled={signingIn}
              onClick={handleSwitchAccount}
              className="btn-flow-water min-h-[44px] px-5 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Switch Google Account</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="clay-puck-white min-h-[44px] px-5 rounded-full text-sm font-semibold text-slate-800 dark:text-white inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Passcode screen before showing settings
  if (!adminUnlockToken) {
    return <PasscodeGate />;
  }

  const handleClearHistory = async () => {
    if (clearingHistory || priceHistory.length === 0) return;
    setClearingHistory(true);
    try {
      const count = priceHistory.length;
      await clearAllPriceHistory(priceHistory.map((h) => h.id));
      setConfirmClearHistory(false);
      pushToast({
        title: 'Price history cleared',
        detail: `Removed ${count} ${count === 1 ? 'record' : 'records'} from history.`,
        tone: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Could not clear history',
        detail: err instanceof Error ? err.message : undefined,
        tone: 'error',
      });
    } finally {
      setClearingHistory(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-6 space-y-6">
      {section === AdminSettingsSection.MENU && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                Admin Settings
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                Choose a management workspace below. Changes sync immediately across all devices.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSection(AdminSettingsSection.PASSCODE)}
                className="btn-flow-glass min-h-[42px] px-3.5 rounded-xl border border-sky-200/80 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-4 h-4 text-[#2874F0] dark:text-sky-400" />
                <span>Passcode</span>
              </button>

              <button
                type="button"
                onClick={() => setAdminUnlockToken(null)}
                className="btn-flow-water min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Lock Settings</span>
              </button>
            </div>
          </div>

          {/* EXACTLY THREE main options in large 3D clay menu cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {/* OPTION 1 – ADD CATEGORY */}
            <button
              type="button"
              onClick={() => setSection(AdminSettingsSection.CATEGORIES)}
              className="group text-left clay-card rounded-[2rem] p-6 sm:p-7 hover:-translate-y-1 transition-all flex flex-col justify-between gap-6 cursor-pointer"
            >
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl clay-puck-blue flex items-center justify-center">
                  <FolderKanban className="w-7 h-7" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#2874F0] dark:text-sky-400">
                    Option 1
                  </p>
                  <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                    Add Category
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                    Create categories with icons or photos, edit names, or safely reassign products before deleting.
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-sky-100 dark:border-slate-800 flex items-center justify-between text-sm font-semibold text-slate-800 dark:text-slate-200">
                <span className="tabular-nums">{categories.length} categories</span>
                <ChevronRight className="w-5 h-5 text-[#2874F0] group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>

            {/* OPTION 2 – ADD ITEMS */}
            <button
              type="button"
              onClick={() => setSection(AdminSettingsSection.PRODUCTS)}
              className="group text-left clay-card rounded-[2rem] p-6 sm:p-7 hover:-translate-y-1 transition-all flex flex-col justify-between gap-6 cursor-pointer"
            >
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl clay-puck-emerald flex items-center justify-center">
                  <PackagePlus className="w-7 h-7" />
                </div>
                <div>
                  <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    Option 2
                  </p>
                  <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                    Add Items
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                    Add products with Find from Google, gallery, or camera photos, pick units, and edit items.
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-sky-100 dark:border-slate-800 flex items-center justify-between text-sm font-semibold text-slate-800 dark:text-slate-200">
                <span className="tabular-nums">{products.length} products</span>
                <ChevronRight className="w-5 h-5 text-emerald-600 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>

            {/* OPTION 3 – CHANGE PRICE */}
            <button
              type="button"
              onClick={() => setSection(AdminSettingsSection.CHANGE_PRICE)}
              className="group text-left clay-card rounded-[2rem] p-6 sm:p-7 hover:-translate-y-1 transition-all flex flex-col justify-between gap-6 cursor-pointer"
            >
              <div className="space-y-4">
                <div className="w-14 h-14 rounded-2xl clay-puck-amber flex items-center justify-center">
                  <IndianRupee className="w-7 h-7" />
                </div>
                <div>
                  <p className="text-xs font-bold text-amber-700 dark:text-amber-400">
                    Option 3
                  </p>
                  <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                    Change Price
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                    Update item prices with locked units, automatic difference tracking, and instant sync.
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-sky-100 dark:border-slate-800 flex items-center justify-between text-sm font-semibold text-slate-800 dark:text-slate-200">
                <span>Live price updater</span>
                <ChevronRight className="w-5 h-5 text-amber-600 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          </div>

          {/* Dedicated Action Buttons: Delete Items, Out of Stock, Clear History, Worker Links */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => setSection(AdminSettingsSection.DELETE_ITEMS)}
              className="btn-flow-rose min-h-[70px] px-5 py-4 rounded-2xl flex items-center justify-between gap-3 cursor-pointer text-left"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-base sm:text-lg font-bold text-white truncate">
                    Delete Items
                  </p>
                  <p className="text-xs text-rose-100 truncate">
                    Remove products from store
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-white shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setSection(AdminSettingsSection.OUT_OF_STOCK)}
              className="btn-flow-amber min-h-[70px] px-5 py-4 rounded-2xl flex items-center justify-between gap-3 cursor-pointer text-left"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <PackageX className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-base sm:text-lg font-bold text-white truncate">
                    Out of Stock
                  </p>
                  <p className="text-xs text-amber-100 tabular-nums truncate">
                    {products.filter((p) => p.inStock === false).length} marked unavailable
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-white shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setConfirmClearHistory(true)}
              className="btn-flow-water min-h-[70px] px-5 py-4 rounded-2xl flex items-center justify-between gap-3 cursor-pointer text-left"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Eraser className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-base sm:text-lg font-bold text-white truncate">
                    Clear History
                  </p>
                  <p className="text-xs text-sky-100 tabular-nums truncate">
                    {priceHistory.length} price {priceHistory.length === 1 ? 'record' : 'records'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-white shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setSection(AdminSettingsSection.WORKERS)}
              className="btn-flow-emerald min-h-[70px] px-5 py-4 rounded-2xl flex items-center justify-between gap-3 cursor-pointer text-left"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-base sm:text-lg font-bold text-white truncate">
                    Workers
                  </p>
                  <p className="text-xs text-emerald-100 tabular-nums truncate">
                    {workers.length} {workers.length === 1 ? 'worker link' : 'worker links'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-white shrink-0" />
            </button>
          </div>
        </>
      )}

      {section === AdminSettingsSection.CATEGORIES && (
        <CategoryManager onBack={() => setSection(AdminSettingsSection.MENU)} />
      )}
      {section === AdminSettingsSection.PRODUCTS && (
        <ProductManager onBack={() => setSection(AdminSettingsSection.MENU)} />
      )}
      {section === AdminSettingsSection.CHANGE_PRICE && (
        <PriceChanger onBack={() => setSection(AdminSettingsSection.MENU)} />
      )}
      {section === AdminSettingsSection.DELETE_ITEMS && (
        <DeleteItemsManager onBack={() => setSection(AdminSettingsSection.MENU)} />
      )}
      {section === AdminSettingsSection.OUT_OF_STOCK && (
        <OutOfStockManager onBack={() => setSection(AdminSettingsSection.MENU)} />
      )}
      {section === AdminSettingsSection.WORKERS && (
        <WorkerManager onBack={() => setSection(AdminSettingsSection.MENU)} />
      )}
      {section === AdminSettingsSection.PASSCODE && (
        <PasscodeChanger onBack={() => setSection(AdminSettingsSection.MENU)} />
      )}

      {/* Clear History Confirmation Modal */}
      {confirmClearHistory && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfirmClearHistory(false)}
        >
          <div
            className="max-w-sm w-full bg-white dark:bg-slate-900 border border-sky-200/70 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Clear Price History?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmClearHistory(false)}
                className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {priceHistory.length === 0
                ? 'Price history is already empty.'
                : `This will permanently delete all ${priceHistory.length} recorded price changes. Product prices will stay unchanged.`}
            </p>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmClearHistory(false)}
                className="flex-1 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={clearingHistory || priceHistory.length === 0}
                onClick={handleClearHistory}
                className="btn-flow-rose flex-1 min-h-[44px] rounded-xl font-semibold text-sm disabled:opacity-50 cursor-pointer"
              >
                {clearingHistory ? 'Clearing...' : 'Clear History'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
