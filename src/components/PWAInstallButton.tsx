import React, { useMemo, useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

const APP_LOGO_SRC =
  '/assets/aistudio/all-brandy-store-logo-online-ecommerce-website-logo-template_463091-2_70fa7689.jpg';

interface PWAInstallButtonProps {
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ className = '' }) => {
  const { isInstalled, inIframe, install } = usePWAInstall();
  const { pushToast } = useStore();
  const [installing, setInstalling] = useState(false);

  const standaloneHref = useMemo(() => {
    if (typeof window === 'undefined') return '/?install=1';
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('install', '1');
      return url.toString();
    } catch {
      return '/?install=1';
    }
  }, []);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (installing) return;
    setInstalling(true);
    try {
      const result = await install();
      if (result === 'accepted') {
        pushToast({
          title: 'Downloading & installing Smart Store...',
          tone: 'success',
        });
      } else if (result === 'unavailable') {
        pushToast({
          title: 'App install unavailable here',
          detail: 'App is already installed or this browser does not allow direct install.',
          tone: 'info',
        });
      }
    } finally {
      setInstalling(false);
    }
  };

  if (inIframe) {
    return (
      <a
        href={standaloneHref}
        target="_blank"
        rel="noopener noreferrer"
        className={`btn-flow-water min-h-[46px] px-4 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${className}`}
      >
        <img
          src={APP_LOGO_SRC}
          alt="Smart Store app logo"
          className="w-6 h-6 rounded-lg object-cover border border-white/75 shrink-0 bg-[#F2F2F2]"
        />
        <Download className="w-4 h-4 shrink-0" />
        <span>Install App</span>
      </a>
    );
  }

  return (
    <button
      type="button"
      disabled={installing}
      onClick={handleInstallClick}
      className={`btn-flow-water min-h-[46px] px-4 rounded-full text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70 ${className}`}
    >
      <img
        src={APP_LOGO_SRC}
        alt="Smart Store app logo"
        className="w-6 h-6 rounded-lg object-cover border border-white/75 shrink-0 bg-[#F2F2F2]"
      />
      <Download className="w-4 h-4 shrink-0" />
      <span>{installing ? 'Installing...' : 'Install App'}</span>
    </button>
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
