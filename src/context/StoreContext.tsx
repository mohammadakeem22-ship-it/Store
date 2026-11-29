import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase/config';
import {
  ADMIN_EMAIL,
  AppTab,
  STORE_ID,
  type PriceHistoryEntry,
  type StoreCategory,
  type StoreProduct,
  type WorkerAccount,
  type WorkerSessionInfo,
} from '../types/store';
import { seedInitialStoreData } from '../services/storeService';

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

interface StoreContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  isWorkerPortal: boolean;
  workerSession: WorkerSessionInfo | null;
  workerError: string | null;
  workers: WorkerAccount[];
  generatedWorkerLinks: Record<string, string>;
  registerGeneratedWorkerLink: (workerId: string, url: string) => void;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  categories: StoreCategory[];
  products: StoreProduct[];
  priceHistory: PriceHistoryEntry[];
  dataLoading: boolean;
  seeding: boolean;
  adminUnlockToken: string | null;
  setAdminUnlockToken: (token: string | null) => void;
  authError: string | null;
  clearAuthError: () => void;
  canUseRedirectAuth: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithGoogleRedirect: () => Promise<void>;
  logout: () => Promise<void>;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  triggerSeedStore: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function readWorkerTokenFromUrl(): string {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  return (params.get('worker') || '').trim();
}

function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true
  );
}

function formatGoogleAuthError(err: unknown): { code: string; message: string } {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const rawMessage = err instanceof Error ? err.message : 'Google Sign-In failed.';
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  if (code === 'auth/popup-blocked' || rawMessage.includes('popup-blocked')) {
    return {
      code,
      message:
        'Your browser blocked the Google sign-in popup. Allow popups or tap "Sign in with Redirect" below.',
    };
  }
  if (
    code === 'auth/operation-not-supported-in-this-environment' ||
    rawMessage.includes('operation-not-supported-in-this-environment')
  ) {
    return {
      code,
      message:
        'Popup sign-in is not supported in this app window. Tap "Sign in with Redirect" or open in your main browser.',
    };
  }
  if (code === 'auth/unauthorized-domain' || rawMessage.includes('unauthorized-domain')) {
    return {
      code,
      message: `Domain "${host}" is not authorized in Firebase Auth. Open the authorized store URL or add this domain in Firebase Console → Authentication → Settings → Authorized domains.`,
    };
  }
  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    rawMessage.includes('popup-closed-by-user') ||
    rawMessage.includes('cancelled-popup-request')
  ) {
    return {
      code,
      message:
        'The Google sign-in window closed before finishing. Please try again or use Redirect Sign-In below.',
    };
  }
  if (code === 'auth/network-request-failed' || rawMessage.includes('network-request-failed')) {
    return {
      code,
      message: 'Network connection error while contacting Google. Check your connection and try again.',
    };
  }
  return { code, message: rawMessage };
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [workerToken] = useState<string>(() => readWorkerTokenFromUrl());
  const isWorkerPortal = workerToken.length > 0;

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(() => isWorkerPortal);
  const [isAdminDoc, setIsAdminDoc] = useState(false);

  const [workerSession, setWorkerSession] = useState<WorkerSessionInfo | null>(null);
  const [workerError, setWorkerError] = useState<string | null>(null);
  const [workers, setWorkers] = useState<WorkerAccount[]>([]);
  const [generatedWorkerLinks, setGeneratedWorkerLinks] = useState<Record<string, string>>({});

  const [activeTab, setActiveTabState] = useState<AppTab>(() => {
    if (isWorkerPortal || typeof window === 'undefined') return AppTab.CATALOG;
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === AppTab.SETTINGS) return AppTab.SETTINGS;
    return AppTab.CATALOG;
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('smart_store_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });

  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryEntry[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  // Kept strictly in React state memory (never localStorage)
  const [adminUnlockToken, setAdminUnlockToken] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const canUseRedirectAuth = !isRunningInIframe();

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const autoSeedAttemptedRef = useRef(false);
  const previousPricesRef = useRef<Map<string, number>>(new Map());
  const initialSnapshotDoneRef = useRef(false);

  const setActiveTab = useCallback(
    (tab: AppTab) => {
      if (isWorkerPortal && tab !== AppTab.CATALOG && tab !== AppTab.CALCULATOR) {
        setActiveTabState(AppTab.CATALOG);
        return;
      }
      setActiveTabState(tab);
    },
    [isWorkerPortal]
  );

  const registerGeneratedWorkerLink = useCallback((workerId: string, url: string) => {
    setGeneratedWorkerLinks((prev) => ({ ...prev, [workerId]: url }));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('smart_store_theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  // Worker special-link mode (NO Google Sign-In, NO Settings page)
  useEffect(() => {
    if (!isWorkerPortal) return;

    let cancelled = false;

    const loadWorkerCatalog = async () => {
      try {
        const res = await fetch('/api/worker/catalog', {
          headers: {
            'X-Worker-Token': workerToken,
          },
        });
        const data = (await res.json()) as {
          worker?: WorkerSessionInfo;
          categories?: StoreCategory[];
          products?: StoreProduct[];
          error?: string;
        };

        if (cancelled) return;

        if (!res.ok || !data.worker) {
          setWorkerError(data.error || 'This worker link is invalid or disabled.');
          setWorkerSession(null);
          setDataLoading(false);
          return;
        }

        const nextProducts = Array.isArray(data.products) ? data.products : [];
        if (initialSnapshotDoneRef.current) {
          for (const item of nextProducts) {
            const prevPrice = previousPricesRef.current.get(item.id);
            if (prevPrice !== undefined && Math.abs(prevPrice - item.currentPrice) > 0.001) {
              const diff = item.currentPrice - prevPrice;
              const direction = diff > 0 ? 'increased' : 'decreased';
              pushToast({
                title: `${item.name} price updated`,
                detail: `Price ${direction} by ₹${Math.abs(diff)} → ₹${item.currentPrice} / ${item.unitLabel}`,
                tone: diff > 0 ? 'info' : 'success',
              });
            }
          }
        } else {
          initialSnapshotDoneRef.current = true;
        }

        const nextMap = new Map<string, number>();
        for (const item of nextProducts) {
          nextMap.set(item.id, item.currentPrice);
        }
        previousPricesRef.current = nextMap;

        setWorkerError(null);
        setWorkerSession(data.worker);
        setCategories(Array.isArray(data.categories) ? data.categories : []);
        setProducts(nextProducts);
        setDataLoading(false);
      } catch {
        if (!cancelled) {
          setWorkerError('Unable to reach store server. Retrying...');
          setDataLoading(false);
        }
      }
    };

    loadWorkerCatalog();
    const interval = setInterval(loadWorkerCatalog, 4000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [isWorkerPortal, workerToken, pushToast]);

  // Auth listener & redirect completion (skipped in special worker link mode)
  useEffect(() => {
    if (isWorkerPortal) {
      setAuthReady(true);
      return;
    }

    let cancelled = false;
    getRedirectResult(auth)
      .then((result) => {
        if (!cancelled && result?.user) {
          setAuthError(null);
          setActiveTabState(AppTab.SETTINGS);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          const formatted = formatGoogleAuthError(err);
          setAuthError(formatted.message);
          setActiveTabState(AppTab.SETTINGS);
        }
      });

    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (cancelled) return;
      setUser(currentUser);
      setAdminUnlockToken(null);
      previousPricesRef.current.clear();
      initialSnapshotDoneRef.current = false;

      if (!currentUser) {
        setIsAdminDoc(false);
        setPriceHistory([]);
        setWorkers([]);
        setAuthReady(true);
        return;
      }

      setAuthError(null);
      try {
        const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid));
        setIsAdminDoc(adminSnap.exists());
      } catch {
        setIsAdminDoc(false);
      }
      setAuthReady(true);
    });

    return () => {
      cancelled = true;
      unsub();
    };
  }, [isWorkerPortal]);

  const isAdmin = useMemo(() => {
    if (isWorkerPortal) return false;
    if (!user || !user.emailVerified) return false;
    const isBootstrapped = user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    return isBootstrapped || isAdminDoc;
  }, [isWorkerPortal, user, isAdminDoc]);

  const triggerSeedStore = useCallback(async () => {
    if (!user || !isAdmin || seeding) return;
    setSeeding(true);
    try {
      await seedInitialStoreData(user);
      pushToast({
        title: 'Store catalog initialized',
        detail: 'Default categories and sample items are ready.',
        tone: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Could not initialize store data',
        detail: err instanceof Error ? err.message : 'Check permissions.',
        tone: 'error',
      });
    } finally {
      setSeeding(false);
    }
  }, [user, isAdmin, seeding, pushToast]);

  // Public Store Catalog real-time listeners (works with or without login)
  useEffect(() => {
    if (isWorkerPortal || !authReady) return;
    setDataLoading(true);

    let catsLoaded = false;
    let prodsLoaded = false;
    const checkDone = () => {
      if (catsLoaded && prodsLoaded) {
        setDataLoading(false);
      }
    };

    const qCats = query(
      collection(db, 'categories'),
      where('storeId', '==', STORE_ID),
      orderBy('sortOrder', 'asc')
    );

    const unsubCats = onSnapshot(
      qCats,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as StoreCategory);
        setCategories(list);
        catsLoaded = true;
        checkDone();

        // Auto-seed once when admin logs into a brand new empty store
        if (list.length === 0 && isAdmin && user && !autoSeedAttemptedRef.current) {
          autoSeedAttemptedRef.current = true;
          seedInitialStoreData(user).catch(() => {
            // Handled cleanly if manual seed needed
          });
        }
      },
      (err) => {
        console.error('Categories snapshot error:', err);
        catsLoaded = true;
        checkDone();
      }
    );

    const qProds = query(
      collection(db, 'products'),
      where('storeId', '==', STORE_ID),
      orderBy('updatedAt', 'desc')
    );

    const unsubProds = onSnapshot(
      qProds,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as StoreProduct);

        // Real-time price change notification across devices
        if (initialSnapshotDoneRef.current) {
          for (const item of list) {
            const prevPrice = previousPricesRef.current.get(item.id);
            if (prevPrice !== undefined && Math.abs(prevPrice - item.currentPrice) > 0.001) {
              const diff = item.currentPrice - prevPrice;
              const direction = diff > 0 ? 'increased' : 'decreased';
              pushToast({
                title: `${item.name} price updated`,
                detail: `Price ${direction} by ₹${Math.abs(diff)} → ₹${item.currentPrice} / ${item.unitLabel}`,
                tone: diff > 0 ? 'info' : 'success',
              });
            }
          }
        } else {
          initialSnapshotDoneRef.current = true;
        }

        const nextMap = new Map<string, number>();
        for (const item of list) {
          nextMap.set(item.id, item.currentPrice);
        }
        previousPricesRef.current = nextMap;

        setProducts(list);
        prodsLoaded = true;
        checkDone();
      },
      (err) => {
        console.error('Products snapshot error:', err);
        prodsLoaded = true;
        checkDone();
      }
    );

    return () => {
      unsubCats();
      unsubProds();
    };
  }, [isWorkerPortal, authReady, isAdmin, user, pushToast]);

  // Authenticated Price History & Admin Workers listeners
  useEffect(() => {
    if (isWorkerPortal || !authReady || !user || !user.emailVerified) {
      setPriceHistory([]);
      setWorkers([]);
      return;
    }

    const qHist = query(
      collection(db, 'priceHistory'),
      where('storeId', '==', STORE_ID),
      orderBy('changedAt', 'desc')
    );

    const unsubHist = onSnapshot(
      qHist,
      (snap) => {
        setPriceHistory(snap.docs.map((d) => d.data() as PriceHistoryEntry));
      },
      (err) => {
        console.error('PriceHistory snapshot error:', err);
      }
    );

    let unsubWorkers: (() => void) | undefined;
    if (isAdmin) {
      const qWorkers = query(collection(db, 'workers'), where('storeId', '==', STORE_ID));
      unsubWorkers = onSnapshot(
        qWorkers,
        (snap) => {
          setWorkers(snap.docs.map((d) => d.data() as WorkerAccount));
        },
        (err) => {
          console.error('Workers snapshot error:', err);
        }
      );
    } else {
      setWorkers([]);
    }

    return () => {
      unsubHist();
      unsubWorkers?.();
    };
  }, [isWorkerPortal, authReady, user, isAdmin]);

  // Keep server catalog cache synchronized whenever Admin's Firestore data updates
  useEffect(() => {
    if (isWorkerPortal || !isAdmin || !user || dataLoading) return;

    const syncCatalogToServer = async () => {
      try {
        const idToken = await user.getIdToken();
        const serializedProducts = products.map((p) => ({
          ...p,
          updatedAtMs: p.updatedAt?.toMillis?.() ?? 0,
        }));
        await fetch('/api/admin/sync-catalog', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            categories,
            products: serializedProducts,
          }),
        });
      } catch {
        // Silent background sync
      }
    };

    syncCatalogToServer();
  }, [isWorkerPortal, isAdmin, user, dataLoading, categories, products]);

  const signInWithGoogleRedirect = useCallback(async () => {
    setAuthError(null);
    if (isRunningInIframe()) {
      const msg =
        'Redirect sign-in cannot run inside an embedded frame. Open the app in a full browser tab to sign in.';
      setAuthError(msg);
      pushToast({ title: 'Open in full tab', detail: msg, tone: 'warning' });
      return;
    }
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      const formatted = formatGoogleAuthError(err);
      setAuthError(formatted.message);
      pushToast({ title: 'Google Sign-In failed', detail: formatted.message, tone: 'error' });
    }
  }, [pushToast]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    const inIframe = isRunningInIframe();

    // In installed standalone PWA outside an iframe, redirect sign-in avoids detached popup issues on mobile
    if (isStandalonePWA() && !inIframe) {
      try {
        await signInWithRedirect(auth, googleProvider);
        return;
      } catch (err) {
        const formatted = formatGoogleAuthError(err);
        setAuthError(formatted.message);
        pushToast({ title: 'Google Sign-In failed', detail: formatted.message, tone: 'error' });
        return;
      }
    }

    const startedAt = Date.now();
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthError(null);
    } catch (err) {
      const elapsed = Date.now() - startedAt;
      const formatted = formatGoogleAuthError(err);
      const isPopupUnsupported =
        formatted.code === 'auth/popup-blocked' ||
        formatted.code === 'auth/operation-not-supported-in-this-environment' ||
        (formatted.code === 'auth/popup-closed-by-user' && elapsed < 700);

      if (isPopupUnsupported && !inIframe) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          const redirectFormatted = formatGoogleAuthError(redirectErr);
          setAuthError(redirectFormatted.message);
          pushToast({
            title: 'Google Sign-In failed',
            detail: redirectFormatted.message,
            tone: 'error',
          });
          return;
        }
      }

      setAuthError(formatted.message);
      pushToast({
        title: 'Google Sign-In failed',
        detail: formatted.message,
        tone: formatted.code === 'auth/popup-closed-by-user' ? 'warning' : 'error',
      });
    }
  }, [pushToast]);

  const logout = useCallback(async () => {
    setAuthError(null);
    setAdminUnlockToken(null);
    setActiveTabState(AppTab.CATALOG);
    await signOut(auth);
  }, []);

  const value: StoreContextValue = {
    user,
    authReady,
    isAdmin,
    isWorkerPortal,
    workerSession,
    workerError,
    workers,
    generatedWorkerLinks,
    registerGeneratedWorkerLink,
    activeTab,
    setActiveTab,
    theme,
    toggleTheme,
    categories,
    products,
    priceHistory,
    dataLoading,
    seeding,
    adminUnlockToken,
    setAdminUnlockToken,
    authError,
    clearAuthError,
    canUseRedirectAuth,
    signInWithGoogle,
    signInWithGoogleRedirect,
    logout,
    toasts,
    pushToast,
    dismissToast,
    triggerSeedStore,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
