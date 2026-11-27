import React, { useState } from 'react';
import { ArrowRight, Calculator, Lock, Moon, ShieldCheck, ShoppingBag, Store, Sun } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const ThreeDCrownEmblem: React.FC = () => (
  <svg viewBox="0 0 88 58" className="w-16 h-11 mx-auto drop-shadow-[0_6px_12px_rgba(245,158,11,0.35)]" aria-hidden="true">
    <defs>
      <linearGradient id="crownGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FDE68A" />
        <stop offset="45%" stopColor="#FBBF24" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
      <linearGradient id="crownRim" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FEF3C7" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
    </defs>
    {/* Sparkle accents matching 3D stage */}
    <path d="M12 18 L19 14 M10 28 L17 27 M76 18 L69 14 M78 28 L71 27" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" />
    {/* Crown body */}
    <path
      d="M22 44 C20 34 19 25 22 20 C25 18 32 25 36 28 C39 20 42 12 44 12 C46 12 49 20 52 28 C56 25 63 18 66 20 C69 25 68 34 66 44 Z"
      fill="url(#crownGold)"
      stroke="url(#crownRim)"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    {/* Glossy top highlights */}
    <circle cx="22" cy="18" r="3.4" fill="#FDE68A" />
    <circle cx="44" cy="11" r="4.2" fill="#FEF3C7" />
    <circle cx="66" cy="18" r="3.4" fill="#FDE68A" />
    {/* Base band */}
    <rect x="21" y="41" width="46" height="7" rx="3.5" fill="url(#crownGold)" stroke="#B45309" strokeWidth="1" />
  </svg>
);

const GoogleGIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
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

export const LoginScreen: React.FC = () => {
  const { signInWithGoogle, theme, toggleTheme } = useStore();
  const [signingIn, setSigningIn] = useState(false);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen text-slate-900 dark:text-slate-100 flex flex-col justify-between p-4 sm:p-8 relative">
      {/* Compact Header */}
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl clay-puck-blue flex items-center justify-center">
            <Store className="w-5 h-5" />
          </div>
          <span className="font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Smart Store
          </span>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="clay-puck-white min-h-[44px] px-4 rounded-2xl text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 text-sm font-semibold cursor-pointer"
          aria-label="Toggle light or dark theme"
        >
          {theme === 'light' ? <Moon className="w-4 h-4 text-[#2563EB]" /> : <Sun className="w-4 h-4 text-amber-400" />}
          <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
        </button>
      </div>

      {/* Main 2-Column 3D Stage */}
      <main className="max-w-5xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left: Store Value Overview */}
        <div className="lg:col-span-6 space-y-5 order-2 lg:order-1">
          <p className="text-sm font-bold text-[#2563EB] dark:text-sky-400">
            Smart Store Price Manager
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
            Live store prices and weight calculations on every counter.
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
            Check the latest item prices, calculate exact gram or packet totals, and sync every store update in real time across devices.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 max-w-xl">
            <div className="clay-card rounded-3xl p-5 space-y-2.5">
              <div className="w-11 h-11 rounded-2xl clay-puck-blue flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                Admin Control
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Passcode-locked settings to add items, manage stock, generate worker links, and update prices.
              </p>
            </div>

            <div className="clay-card rounded-3xl p-5 space-y-2.5">
              <div className="w-11 h-11 rounded-2xl clay-puck-emerald flex items-center justify-center">
                <Calculator className="w-5 h-5" />
              </div>
              <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                Smart Calculator
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Instant search, bold prices, and built-in gram, litre, and packet calculator.
              </p>
            </div>
          </div>
        </div>

        {/* Right: 3D Claymorphic Login Card Stage (exact architectural homage without cartoon characters) */}
        <div className="lg:col-span-6 order-1 lg:order-2 flex justify-center">
          <div className="relative w-full max-w-[400px]">
            {/* 3D Cobalt Podium Shadow under the card */}
            <div
              aria-hidden="true"
              className="absolute -bottom-5 left-1/2 -translate-x-1/2 w-[88%] h-10 rounded-full bg-blue-600/25 dark:bg-sky-500/20 blur-md"
            />

            {/* Stacked Outer Clay Shell */}
            <div className="clay-stage-card rounded-[2.5rem] overflow-hidden relative">
              {/* Top Cream 3D Header Tier */}
              <div className="px-6 pt-7 pb-9 text-center space-y-2">
                <ThreeDCrownEmblem />
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#2563EB] dark:text-sky-300">
                  Welcome Back
                </h2>
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  Sign in to manage your store prices
                </p>
              </div>

              {/* Overlapping Lower 3D Front Clay Panel */}
              <div className="clay-stage-card -mt-4 rounded-[2.25rem] px-6 pt-7 pb-7 space-y-4">
                {/* Sculpted Inset Info Row 1 (Blue Circular Medallion + Recessed Trough) */}
                <div className="clay-inset rounded-full p-2 pr-4 flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full clay-puck-blue flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-white truncate">
                      Live Catalog &amp; Rates
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      Real-time prices in Indian Rupees
                    </p>
                  </div>
                </div>

                {/* Sculpted Inset Info Row 2 (Blue Circular Medallion + Recessed Trough) */}
                <div className="clay-inset rounded-full p-2 pr-4 flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full clay-puck-blue flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-white truncate">
                      Passcode Protected Admin
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      Categories, items &amp; worker links
                    </p>
                  </div>
                </div>

                {/* Primary 3D Tactile Cobalt CTA Button */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={signingIn}
                    className="btn-flow-water w-full min-h-[54px] px-6 rounded-full font-display font-bold text-base sm:text-lg flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
                  >
                    <span>{signingIn ? 'Signing in...' : 'Sign In'}</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>

                {/* Divider */}
                <div className="flex items-center gap-3 pt-1">
                  <span className="flex-1 h-px bg-sky-200/80 dark:bg-slate-700" />
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    or continue with
                  </span>
                  <span className="flex-1 h-px bg-sky-200/80 dark:bg-slate-700" />
                </div>

                {/* 3D Circular Google Action Puck */}
                <div className="flex items-center justify-center gap-4 pt-0.5">
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={signingIn}
                    aria-label="Continue with Google"
                    className="clay-puck-white w-14 h-14 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition-transform disabled:opacity-60 cursor-pointer"
                  >
                    <GoogleGIcon className="w-6 h-6" />
                  </button>
                </div>

                <p className="text-center text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-1">
                  Store owner accounts unlock Admin Settings with passcode verification.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between pt-4 border-t border-sky-200/60 dark:border-slate-800/70">
        <span>Smart Store Price Manager</span>
        <span>Asia/Kolkata (IST)</span>
      </footer>
    </div>
  );
};
