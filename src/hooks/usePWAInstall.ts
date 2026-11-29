import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type InstallPromptResult = 'accepted' | 'dismissed' | 'unavailable';

let capturedPrompt: BeforeInstallPromptEvent | null = null;
let capturedInstalled = false;
const subscribers = new Set<() => void>();

function notifySubscribers(): void {
  subscribers.forEach((cb) => cb());
}

function checkIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function checkIsInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

if (typeof window !== 'undefined') {
  capturedInstalled = checkIsStandalone();

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    capturedPrompt = e as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener('appinstalled', () => {
    capturedInstalled = true;
    capturedPrompt = null;
    notifySubscribers();
  });
}

async function waitForCapturedPrompt(timeoutMs = 1500): Promise<BeforeInstallPromptEvent | null> {
  if (capturedPrompt) return capturedPrompt;
  if (typeof window === 'undefined') return null;

  if ('serviceWorker' in navigator) {
    try {
      await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((resolve) => setTimeout(resolve, 800)),
      ]);
    } catch {
      // Ignore SW readiness check failures
    }
  }

  if (capturedPrompt) return capturedPrompt;

  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: BeforeInstallPromptEvent | null) => {
      if (settled) return;
      settled = true;
      subscribers.delete(onUpdate);
      clearTimeout(timer);
      resolve(value);
    };

    const onUpdate = () => {
      if (capturedPrompt) {
        finish(capturedPrompt);
      }
    };

    const timer = window.setTimeout(() => {
      finish(capturedPrompt);
    }, timeoutMs);

    subscribers.add(onUpdate);
  });
}

export function usePWAInstall() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(
    () => capturedPrompt
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(
    () => capturedInstalled || checkIsStandalone()
  );
  const [isIOS, setIsIOS] = useState(false);
  const [inIframe, setInIframe] = useState<boolean>(() => checkIsInIframe());

  useEffect(() => {
    const syncState = () => {
      setPromptEvent(capturedPrompt);
      setIsInstalled(capturedInstalled || checkIsStandalone());
    };

    subscribers.add(syncState);
    syncState();

    const userAgent = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));
    setInIframe(checkIsInIframe());

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleDisplayChange = () => {
      if (mediaQuery.matches) {
        capturedInstalled = true;
      }
      syncState();
    };
    mediaQuery.addEventListener('change', handleDisplayChange);

    return () => {
      subscribers.delete(syncState);
      mediaQuery.removeEventListener('change', handleDisplayChange);
    };
  }, []);

  const install = async (): Promise<InstallPromptResult> => {
    const current = capturedPrompt ?? (await waitForCapturedPrompt(1500));
    if (!current) return 'unavailable';

    await current.prompt();
    const { outcome } = await current.userChoice;
    capturedPrompt = null;
    if (outcome === 'accepted') {
      capturedInstalled = true;
      notifySubscribers();
      return 'accepted';
    }
    notifySubscribers();
    return 'dismissed';
  };

  return {
    isInstallable: Boolean(promptEvent) && !isInstalled,
    isInstalled,
    isIOS,
    inIframe,
    install,
  };
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
