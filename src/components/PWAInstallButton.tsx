import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="btn-flow-water min-h-[46px] px-4 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
      >
        <img
          src="/pwa-192x192.png"
          alt="Smart Store app logo"
          className="w-5 h-5 rounded-md border border-white/60 shrink-0"
        />
        <Download className="w-4 h-4 shrink-0" />
        <span>Install App</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="max-w-sm w-full clay-stage-card rounded-[2rem] p-6 space-y-4 shadow-2xl text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <span className="text-xs font-bold text-[#2563EB] dark:text-sky-300">
                Download Smart Store App
              </span>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[34px] min-w-[34px] rounded-full text-slate-400 hover:bg-sky-50 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                aria-label="Close install instructions"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-2.5 pt-1">
              <img
                src="/pwa-512x512.png"
                alt="Smart Store App Icon"
                className="w-20 h-20 rounded-3xl shadow-lg border-2 border-white dark:border-slate-700"
              />
              <h3 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                Smart Store
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {isIOS
                  ? 'Add Smart Store to your iPhone or iPad home screen with this app logo:'
                  : 'Install Smart Store directly onto your device home screen or desktop with this app logo:'}
              </p>
            </div>

            {isIOS ? (
              <div className="clay-inset rounded-2xl p-4 text-left text-xs sm:text-sm text-slate-700 dark:text-slate-300 space-y-2">
                <p className="flex items-center gap-2">
                  <Share className="w-4 h-4 text-[#2563EB] shrink-0" />
                  <span>
                    1. Tap the <strong>Share</strong> button in Safari toolbar.
                  </span>
                </p>
                <p>
                  2. Scroll down and tap <strong>Add to Home Screen</strong>.
                </p>
              </div>
            ) : (
              <div className="clay-inset rounded-2xl p-4 text-left text-xs sm:text-sm text-slate-700 dark:text-slate-300 space-y-2">
                <p>
                  1. Open your browser menu (<strong>⋮</strong> on Android Chrome or the install icon in desktop address bar).
                </p>
                <p>
                  2. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="btn-flow-water w-full min-h-[44px] rounded-full font-semibold text-sm cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 left-4 z-40 clay-card rounded-full px-3.5 py-2 flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Showing cached store data</span>
    </div>
  );
};
