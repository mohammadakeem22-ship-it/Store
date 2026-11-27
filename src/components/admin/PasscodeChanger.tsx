import React, { useState } from 'react';
import { ArrowLeft, Check, KeyRound, ShieldAlert } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

interface PasscodeChangerProps {
  onBack: () => void;
}

export const PasscodeChanger: React.FC<PasscodeChangerProps> = ({ onBack }) => {
  const { user, adminUnlockToken, setAdminUnlockToken, pushToast } = useStore();
  const [currentPasscode, setCurrentPasscode] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !adminUnlockToken || saving) return;

    setErrorMsg(null);
    if (newPasscode.trim().length < 4 || newPasscode.trim().length > 20) {
      setErrorMsg('New passcode must be between 4 and 20 characters.');
      return;
    }
    if (newPasscode.trim() !== confirmPasscode.trim()) {
      setErrorMsg('New passcode and confirmation do not match.');
      return;
    }

    setSaving(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/admin/change-passcode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
          'X-Admin-Unlock-Token': adminUnlockToken,
        },
        body: JSON.stringify({
          currentPasscode: currentPasscode.trim(),
          newPasscode: newPasscode.trim(),
        }),
      });

      const data = (await res.json()) as {
        updated?: boolean;
        unlockToken?: string;
        error?: string;
      };

      if (!res.ok || !data.updated) {
        setErrorMsg(data.error || 'Could not update passcode.');
        return;
      }

      if (data.unlockToken) {
        setAdminUnlockToken(data.unlockToken);
      }

      pushToast({
        title: 'Admin passcode updated',
        detail: 'Your new passcode is active immediately.',
        tone: 'success',
      });
      onBack();
    } catch {
      setErrorMsg('Network error updating passcode.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Settings
        </button>
        <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
          Change Admin Passcode
        </h2>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2874F0] dark:text-blue-400 flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
              Update Security Passcode
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Verified and stored securely as a salted hash on the server.
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">
            Current Passcode *
          </label>
          <input
            type="password"
            required
            autoComplete="off"
            value={currentPasscode}
            onChange={(e) => setCurrentPasscode(e.target.value)}
            className="w-full min-h-[44px] px-3.5 font-mono-num rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">
            New Passcode (4–20 characters) *
          </label>
          <input
            type="password"
            required
            minLength={4}
            maxLength={20}
            autoComplete="off"
            value={newPasscode}
            onChange={(e) => setNewPasscode(e.target.value)}
            className="w-full min-h-[44px] px-3.5 font-mono-num rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 block">
            Confirm New Passcode *
          </label>
          <input
            type="password"
            required
            minLength={4}
            maxLength={20}
            autoComplete="off"
            value={confirmPasscode}
            onChange={(e) => setConfirmPasscode(e.target.value)}
            className="w-full min-h-[44px] px-3.5 font-mono-num rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
          />
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="btn-flow-water w-full min-h-[48px] rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>{saving ? 'Updating...' : 'Save New Passcode'}</span>
        </button>
      </form>
    </div>
  );
};
