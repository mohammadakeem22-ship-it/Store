/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useCallback, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CalculatorPage } from './components/CalculatorPage';
import { CatalogPage } from './components/CatalogPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeaderNav } from './components/HeaderNav';
import { LoginScreen } from './components/LoginScreen';
import { PriceHistoryPage } from './components/PriceHistoryPage';
import { SplashLoader } from './components/SplashLoader';
import { ToastContainer } from './components/ToastContainer';
import { WaterBackdrop } from './components/WaterBackdrop';
import { AdminSettingsPage } from './components/admin/AdminSettingsPage';
import { StoreProvider, useStore } from './context/StoreContext';
import { AppTab } from './types/store';

const StoreWorkspace: React.FC = () => {
  const { authReady, user, activeTab, isWorkerPortal, workerSession, workerError } = useStore();
  const [splashFinished, setSplashFinished] = useState(false);

  const handleSplashComplete = useCallback(() => {
    setSplashFinished(true);
  }, []);

  const showSplash = !splashFinished || !authReady;

  return (
    <>
      <AnimatePresence mode="wait">
        {showSplash ? (
          <SplashLoader key="splash" durationMs={5000} onComplete={handleSplashComplete} />
        ) : isWorkerPortal ? (
          workerError && !workerSession ? (
            <motion.div
              key="worker-error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.35 }}
              className="min-h-screen flex items-center justify-center p-4 relative text-slate-900 dark:text-slate-100"
            >
              <WaterBackdrop />
              <div className="max-w-md w-full bg-white/88 dark:bg-slate-900/88 backdrop-blur-md border border-sky-200/70 dark:border-sky-800/40 rounded-3xl p-8 text-center space-y-3 shadow-lg">
                <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
                  <ShieldAlert className="w-7 h-7" />
                </div>
                <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                  Worker Access Unavailable
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {workerError}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-500 pt-1">
                  Ask your store administrator for a new special worker link.
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="worker-workspace"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.35 }}
              className="min-h-screen flex flex-col relative text-slate-900 dark:text-slate-100 pb-20 md:pb-8"
            >
              <WaterBackdrop />
              <HeaderNav />

              <main className="flex-1 overflow-x-hidden">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab === AppTab.CALCULATOR ? AppTab.CALCULATOR : AppTab.CATALOG}
                    initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {activeTab === AppTab.CALCULATOR ? <CalculatorPage /> : <CatalogPage />}
                  </motion.div>
                </AnimatePresence>
              </main>

              <ToastContainer />
            </motion.div>
          )
        ) : !user ? (
          <motion.div
            key="login"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35 }}
          >
            <WaterBackdrop />
            <LoginScreen />
          </motion.div>
        ) : (
          <motion.div
            key="workspace"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35 }}
            className="min-h-screen flex flex-col relative text-slate-900 dark:text-slate-100 pb-20 md:pb-8"
          >
            <WaterBackdrop />
            <HeaderNav />

            <main className="flex-1 overflow-x-hidden">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                >
                  {activeTab === AppTab.CATALOG && <CatalogPage />}
                  {activeTab === AppTab.CALCULATOR && <CalculatorPage />}
                  {activeTab === AppTab.HISTORY && <PriceHistoryPage />}
                  {activeTab === AppTab.SETTINGS && <AdminSettingsPage />}
                </motion.div>
              </AnimatePresence>
            </main>

            <ToastContainer />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <StoreWorkspace />
      </StoreProvider>
    </ErrorBoundary>
  );
}
