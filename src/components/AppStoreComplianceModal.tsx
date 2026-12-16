import { useState } from 'react';
import { ShieldCheck, Trash2, X } from 'lucide-react';

interface AppStoreComplianceModalProps {
  open: boolean;
  onClose: () => void;
  onClearAllData?: () => void;
}

export function AppStoreComplianceModal({
  open,
  onClose,
  onClearAllData,
}: AppStoreComplianceModalProps) {
  const [confirmingDelete, setConfirmingDelete] = useState<boolean>(false);
  const [deletedNotice, setDeletedNotice] = useState<boolean>(false);

  if (!open) return null;

  const handleConfirmDelete = () => {
    onClearAllData?.();
    setConfirmingDelete(false);
    setDeletedNotice(true);
    window.setTimeout(() => setDeletedNotice(false), 3000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compliance-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl pb-safe">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-800">
              <ShieldCheck className="h-4 w-4 text-teal-700" />
              <span>Safety, Medical Notice &amp; Privacy</span>
            </div>
            <h2
              id="compliance-modal-title"
              className="mt-1 font-display text-lg font-semibold text-slate-900"
            >
              How SelfTriage Protects Your Well-Being &amp; Privacy
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
            aria-label="Close safety and privacy notice"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-600">
          <section className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-800">
              1. Non-Diagnostic Wellness Notice
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              SelfTriage is an educational self-reflection and habit-tracking companion. It is not a medical device and does not diagnose, treat, cure, or prevent any medical or psychiatric condition. Always seek advice from a qualified physician, therapist, or licensed healthcare professional before making medical decisions. If you are in immediate danger or crisis, call or text <strong>988</strong> (US/Canada) or contact your local emergency services.
            </p>
          </section>

          <section className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-800">
              2. Strict Local Datastore &amp; Zero Cloud Tracking
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Your mood logs, journal entries, saved books, and life-stage preferences are stored exclusively in this device&apos;s local datastore—never uploaded to any app cloud database. SelfTriage does not require an account, does not sell data, and uses zero third-party ad trackers. When you explicitly run an Adaptive Check-In or ask for a journal prompt, only that prompt context is sent over HTTPS to generate suggestions.
            </p>
          </section>

          <section className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-800">
              3. Optional iCloud Drive (iOS) / Google Drive (Android) Backup
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              You remain in full control: push a portable backup file to your own Apple iCloud Drive (iOS Files) or Google Drive (Android) anytime via your device&apos;s native Share Sheet, export clinical summaries or CSV files for your doctor, or permanently erase all on-device entries below.
            </p>

            {onClearAllData && (
              <div className="mt-3 pt-3 border-t border-slate-200/80 flex flex-wrap items-center gap-2.5">
                {!confirmingDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100/70 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Erase All On-Device Data</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleConfirmDelete}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-800 transition-colors"
                    >
                      <span>Confirm Permanent Erase</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(false)}
                      className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </>
                )}

                {deletedNotice && (
                  <span role="status" className="text-xs font-medium text-teal-800">
                    All local entries erased.
                  </span>
                )}
              </div>
            )}
          </section>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[44px] rounded-lg bg-teal-700 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800"
        >
          Close
        </button>
      </div>
    </div>
  );
}
