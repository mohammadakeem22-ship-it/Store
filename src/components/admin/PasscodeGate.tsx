import React, { useState } from 'react';
import { Delete, KeyRound, Lock, ShieldAlert } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { PWAInstallButton } from '../PWAInstallButton';

export const PasscodeGate: React.FC = () => {
  const { setAdminUnlockToken, pushToast } = useStore();
  const [passcode, setPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleDigit = (digit: string) => {
    if (passcode.length >= 20) return;
    setErrorMsg(null);
    setPasscode((prev) => prev + digit);
  };

  const handleBackspace = () => {
    setErrorMsg(null);
    setPasscode((prev) => prev.slice(0, -1));
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!passcode.trim() || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/verify-passcode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });

      const data = (await res.json()) as {
        unlocked?: boolean;
        unlockToken?: string;
        error?: string;
      };

      if (!res.ok || !data.unlocked || !data.unlockToken) {
        setErrorMsg(data.error || 'Incorrect admin passcode.');
        setPasscode('');
        return;
      }

      setAdminUnlockToken(data.unlockToken);
      setPasscode('');
      pushToast({
        title: 'Admin Settings unlocked',
        tone: 'success',
      });
    } catch {
      setErrorMsg('Unable to verify passcode right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-8 sm:py-12">
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-[85%] h-8 rounded-full bg-blue-600/20 dark:bg-sky-500/15 blur-md"
        />

        <div className="clay-stage-card rounded-[2.5rem] p-6 sm:p-8 space-y-6 relative">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-3xl clay-puck-blue flex items-center justify-center mx-auto">
              <Lock className="w-7 h-7" />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2563EB] dark:text-sky-300">
              Admin Settings
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Enter your store passcode to manage categories, items, prices, and workers.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="clay-inset rounded-full p-1.5 pr-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full clay-puck-blue flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4" />
              </div>
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                value={passcode}
                onChange={(e) => {
                  setErrorMsg(null);
                  setPasscode(e.target.value);
                }}
                placeholder="Enter passcode"
                className="w-full min-h-[42px] bg-transparent text-center font-mono-num text-xl tracking-[0.25em] text-slate-900 dark:text-white placeholder:tracking-normal placeholder:text-sm placeholder:font-sans placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Tactile 3D Clay Keypad */}
            <div className="grid grid-cols-3 gap-3">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="clay-puck-white min-h-[52px] rounded-2xl font-mono-num text-lg font-bold text-slate-900 dark:text-white hover:scale-[1.03] active:scale-95 transition-transform cursor-pointer"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setPasscode('');
                  setErrorMsg(null);
                }}
                className="clay-inset min-h-[52px] rounded-2xl text-xs font-bold text-slate-600 dark:text-slate-300 active:scale-95 transition-transform cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="clay-puck-white min-h-[52px] rounded-2xl font-mono-num text-lg font-bold text-slate-900 dark:text-white hover:scale-[1.03] active:scale-95 transition-transform cursor-pointer"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                className="clay-inset min-h-[52px] rounded-2xl text-slate-700 dark:text-slate-200 flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
                aria-label="Backspace"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>

            <button
              type="submit"
              disabled={!passcode.trim() || submitting}
              className="btn-flow-water w-full min-h-[52px] rounded-full font-display font-bold text-base disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Verifying...' : 'Unlock Settings'}
            </button>
          </form>

          <div className="pt-2 border-t border-sky-100/80 dark:border-slate-800/80 flex justify-center">
            <PWAInstallButton className="w-full min-h-[48px]" />
          </div>
        </div>
      </div>
    </div>
  );
};
