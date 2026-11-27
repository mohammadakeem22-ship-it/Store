import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Link2,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { deleteWorkerRecord, saveWorkerRecord } from '../../services/storeService';
import { type WorkerAccount } from '../../types/store';

interface WorkerManagerProps {
  onBack: () => void;
}

export const WorkerManager: React.FC<WorkerManagerProps> = ({ onBack }) => {
  const {
    user,
    adminUnlockToken,
    workers,
    generatedWorkerLinks,
    registerGeneratedWorkerLink,
    pushToast,
  } = useStore();

  const [displayName, setDisplayName] = useState('');
  const [stationLabel, setStationLabel] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [busyWorkerId, setBusyWorkerId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [latestCreated, setLatestCreated] = useState<{
    id: string;
    name: string;
    station: string;
    url: string;
  } | null>(null);
  const [confirmDeleteWorker, setConfirmDeleteWorker] = useState<WorkerAccount | null>(null);

  const sortedWorkers = useMemo(() => {
    return [...workers].sort((a, b) => a.displayName.localeCompare(b.displayName));
  }, [workers]);

  const copySpecialLink = async (workerId: string, url: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      }
      setCopiedId(workerId);
      setTimeout(() => {
        setCopiedId((prev) => (prev === workerId ? null : prev));
      }, 2500);
      pushToast({
        title: 'Special worker link copied',
        detail: 'Share this private link with the worker. No sign-in or settings shown.',
        tone: 'success',
      });
    } catch {
      pushToast({
        title: 'Copy link manually',
        detail: 'Select the link box to copy it.',
        tone: 'info',
      });
    }
  };

  const requestSpecialLinkFromServer = async (payload: {
    workerId: string;
    displayName: string;
    stationLabel: string;
    contactInfo: string;
    active: boolean;
  }): Promise<string> => {
    if (!user || !adminUnlockToken) {
      throw new Error('Admin unlock session expired. Lock and re-enter passcode.');
    }

    const idToken = await user.getIdToken();
    const res = await fetch('/api/admin/workers/generate-link', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
        'x-admin-unlock-token': adminUnlockToken,
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json()) as { token?: string; error?: string };
    if (!res.ok || !data.token) {
      throw new Error(data.error || 'Could not generate special worker link.');
    }

    return `${window.location.origin}/?worker=${encodeURIComponent(data.token)}`;
  };

  const handleSubmitNewWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || submitting) return;

    const cleanName = displayName.trim();
    const cleanStation = stationLabel.trim();
    const cleanContact = contactInfo.trim();

    if (!cleanName || !cleanStation) {
      pushToast({
        title: 'Missing worker details',
        detail: 'Enter both Worker Name and Station / Role.',
        tone: 'warning',
      });
      return;
    }

    setSubmitting(true);
    try {
      const workerId = await saveWorkerRecord(
        {
          displayName: cleanName,
          stationLabel: cleanStation,
          contactInfo: cleanContact,
          active: true,
        },
        null,
        user
      );

      const url = await requestSpecialLinkFromServer({
        workerId,
        displayName: cleanName,
        stationLabel: cleanStation,
        contactInfo: cleanContact,
        active: true,
      });

      registerGeneratedWorkerLink(workerId, url);
      setLatestCreated({
        id: workerId,
        name: cleanName,
        station: cleanStation,
        url,
      });
      setDisplayName('');
      setStationLabel('');
      setContactInfo('');

      await copySpecialLink(workerId, url);
    } catch (err) {
      pushToast({
        title: 'Could not create worker link',
        detail: err instanceof Error ? err.message : undefined,
        tone: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRotateWorkerLink = async (worker: WorkerAccount) => {
    if (!user || busyWorkerId) return;
    setBusyWorkerId(worker.id);
    try {
      const url = await requestSpecialLinkFromServer({
        workerId: worker.id,
        displayName: worker.displayName,
        stationLabel: worker.stationLabel,
        contactInfo: worker.email || '',
        active: worker.active,
      });

      registerGeneratedWorkerLink(worker.id, url);
      setLatestCreated({
        id: worker.id,
        name: worker.displayName,
        station: worker.stationLabel,
        url,
      });

      await copySpecialLink(worker.id, url);
      pushToast({
        title: `New special link generated for ${worker.displayName}`,
        detail: 'Previous link for this worker is now replaced.',
        tone: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Could not generate new link',
        detail: err instanceof Error ? err.message : undefined,
        tone: 'error',
      });
    } finally {
      setBusyWorkerId(null);
    }
  };

  const handleToggleWorkerStatus = async (worker: WorkerAccount) => {
    if (!user || !adminUnlockToken || busyWorkerId) return;
    setBusyWorkerId(worker.id);
    const nextActive = !worker.active;

    try {
      await saveWorkerRecord(
        {
          displayName: worker.displayName,
          stationLabel: worker.stationLabel,
          contactInfo: worker.email || '',
          active: nextActive,
        },
        worker,
        user
      );

      const idToken = await user.getIdToken();
      await fetch('/api/admin/workers/set-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
          'x-admin-unlock-token': adminUnlockToken,
        },
        body: JSON.stringify({
          workerId: worker.id,
          displayName: worker.displayName,
          stationLabel: worker.stationLabel,
          contactInfo: worker.email || '',
          active: nextActive,
        }),
      });

      pushToast({
        title: nextActive ? `Enabled ${worker.displayName}` : `Paused ${worker.displayName}`,
        detail: nextActive
          ? 'Worker special link can view store prices again.'
          : 'Worker special link is paused until re-enabled.',
        tone: nextActive ? 'success' : 'warning',
      });
    } catch (err) {
      pushToast({
        title: 'Could not update worker status',
        detail: err instanceof Error ? err.message : undefined,
        tone: 'error',
      });
    } finally {
      setBusyWorkerId(null);
    }
  };

  const handleDeleteWorker = async () => {
    if (!confirmDeleteWorker || !user || !adminUnlockToken || busyWorkerId) return;
    const target = confirmDeleteWorker;
    setBusyWorkerId(target.id);
    try {
      await deleteWorkerRecord(target.id);
      const idToken = await user.getIdToken();
      await fetch(`/api/admin/workers/${encodeURIComponent(target.id)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${idToken}`,
          'x-admin-unlock-token': adminUnlockToken,
        },
      });
      if (latestCreated?.id === target.id) {
        setLatestCreated(null);
      }
      setConfirmDeleteWorker(null);
      pushToast({
        title: `Removed ${target.displayName}`,
        detail: 'Their special worker link has been permanently revoked.',
        tone: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'Could not remove worker',
        detail: err instanceof Error ? err.message : undefined,
        tone: 'error',
      });
    } finally {
      setBusyWorkerId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="btn-flow-glass min-h-[44px] px-3.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Settings
        </button>
        <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
          Worker Special Links
        </h2>
      </div>

      {/* Add Worker & Generate Special Link Form */}
      <form
        onSubmit={handleSubmitNewWorker}
        className="bg-white/88 dark:bg-slate-900/82 backdrop-blur-md border border-sky-200/70 dark:border-sky-800/40 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xs"
      >
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl btn-flow-water flex items-center justify-center shrink-0">
            <UserPlus className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Add Worker &amp; Generate Special Link
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Fill worker details and submit to create a direct private store link. Workers opening this link go straight to prices and calculator without Sign-In or Settings pages.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label
              htmlFor="worker-name-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Worker Name *
            </label>
            <input
              id="worker-name-input"
              type="text"
              required
              maxLength={60}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Rahul Sharma"
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
            />
          </div>

          <div>
            <label
              htmlFor="worker-station-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Station / Role *
            </label>
            <input
              id="worker-station-input"
              type="text"
              required
              maxLength={60}
              value={stationLabel}
              onChange={(e) => setStationLabel(e.target.value)}
              placeholder="e.g. Billing Counter 1"
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
            />
          </div>

          <div>
            <label
              htmlFor="worker-contact-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Phone or Shift Note (Optional)
            </label>
            <input
              id="worker-contact-input"
              type="text"
              maxLength={120}
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              placeholder="e.g. Morning shift / 98765..."
              className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2874F0]"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Special links hide Sign-In and Admin Settings automatically.</span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-flow-water min-h-[46px] px-5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer shrink-0"
          >
            <Link2 className="w-4 h-4" />
            <span>{submitting ? 'Generating Link...' : 'Submit & Generate Special Link'}</span>
          </button>
        </div>
      </form>

      {/* Latest Generated Link Highlight Banner */}
      {latestCreated && (
        <div className="bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                Special Link Ready
              </p>
              <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                {latestCreated.name} · {latestCreated.station}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLatestCreated(null)}
              className="min-h-[34px] min-w-[34px] rounded-lg text-slate-500 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 flex items-center justify-center cursor-pointer"
              aria-label="Dismiss generated link banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              readOnly
              value={latestCreated.url}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Generated special worker URL"
              className="flex-1 min-h-[42px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-xs font-mono text-slate-800 dark:text-slate-200 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => copySpecialLink(latestCreated.id, latestCreated.url)}
              className="btn-flow-emerald min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              {copiedId === latestCreated.id ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy Link</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Registered Workers List */}
      <div className="bg-white/88 dark:bg-slate-900/82 backdrop-blur-md border border-sky-200/70 dark:border-sky-800/40 rounded-3xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-sky-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#2874F0] dark:text-sky-400" />
            <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Registered Workers ({sortedWorkers.length})
            </h3>
          </div>
        </div>

        {sortedWorkers.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No workers added yet. Fill in worker details above to generate their special link.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {sortedWorkers.map((worker) => {
              const linkUrl = generatedWorkerLinks[worker.id];
              const isBusy = busyWorkerId === worker.id;
              return (
                <div key={worker.id} className="p-4 sm:px-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                          {worker.displayName}
                        </p>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                            worker.active
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {worker.active ? 'Active' : 'Paused'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                        {worker.stationLabel}
                        {worker.email ? ` · ${worker.email}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRotateWorkerLink(worker)}
                        className="btn-flow-water min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                        <span>Generate New Special Link</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleWorkerStatus(worker)}
                        className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        {worker.active ? (
                          <>
                            <PauseCircle className="w-4 h-4 text-amber-600" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <PlayCircle className="w-4 h-4 text-emerald-600" />
                            <span>Enable</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteWorker(worker)}
                        className="min-h-[40px] px-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  {linkUrl && (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-sky-50/80 dark:bg-slate-800/70 border border-sky-100 dark:border-slate-700 rounded-xl p-2.5">
                      <input
                        type="text"
                        readOnly
                        value={linkUrl}
                        onFocus={(e) => e.currentTarget.select()}
                        aria-label={`Special link for ${worker.displayName}`}
                        className="flex-1 min-h-[36px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-sky-200/70 dark:border-slate-700 text-xs font-mono text-slate-700 dark:text-slate-200 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => copySpecialLink(worker.id, linkUrl)}
                        className="btn-flow-emerald min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                      >
                        {copiedId === worker.id ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Link</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete Worker Confirmation Modal */}
      {confirmDeleteWorker && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfirmDeleteWorker(null)}
        >
          <div
            className="max-w-sm w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Remove Worker?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmDeleteWorker(null)}
                className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300">
              Remove <strong>{confirmDeleteWorker.displayName}</strong> and permanently disable their special store link?
            </p>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteWorker(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyWorkerId === confirmDeleteWorker.id}
                onClick={handleDeleteWorker}
                className="btn-flow-rose flex-1 min-h-[44px] rounded-xl font-semibold text-sm disabled:opacity-50 cursor-pointer"
              >
                {busyWorkerId === confirmDeleteWorker.id ? 'Removing...' : 'Remove Worker'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
