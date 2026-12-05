import { X, Trash2, Sparkles, Clock, FileText } from "lucide-react";
import { QueuedPhotoCheck, SavedFieldRecord } from "../types";

interface FieldLogModalProps {
  open: boolean;
  onClose: () => void;
  records: SavedFieldRecord[];
  queue: QueuedPhotoCheck[];
  effectiveOnline: boolean;
  syncingId: string | null;
  onOpenRecord: (rec: SavedFieldRecord) => void;
  onDeleteRecord: (id: string) => void;
  onSyncQueued: (item: QueuedPhotoCheck) => void;
  onDeleteQueued: (id: string) => void;
}

export function FieldLogModal({
  open,
  onClose,
  records,
  queue,
  effectiveOnline,
  syncingId,
  onOpenRecord,
  onDeleteRecord,
  onSyncQueued,
  onDeleteQueued,
}: FieldLogModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4">
      <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-[#F6F5EE] p-4 shadow-xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Field Log &amp; Offline Sync Queue
            </h2>
            <p className="text-xs text-slate-600">
              Stored locally on your phone for zero-signal field access
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-stone-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Queued Offline Photos */}
        <div className="mt-4">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-900">
            <Clock className="h-3.5 w-3.5" />
            Pending Offline AI Queue ({queue.length})
          </h3>

          {queue.length === 0 ? (
            <p className="mt-1.5 rounded-xl bg-white p-3 text-xs text-slate-500">
              No queued offline photo checks.
            </p>
          ) : (
            <div className="mt-2 space-y-2">
              {queue.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900">
                      {item.plot.crop.toUpperCase()} · {item.plot.district}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Saved {new Date(item.createdAt).toLocaleTimeString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!effectiveOnline || syncingId === item.id}
                      onClick={() => onSyncQueued(item)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#12372A] px-2.5 py-1.5 text-[11px] font-bold text-white disabled:opacity-45"
                    >
                      <Sparkles className="h-3 w-3 text-amber-300" />
                      {syncingId === item.id
                        ? "Syncing..."
                        : effectiveOnline
                        ? "Sync AI"
                        : "Need Signal"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteQueued(item.id)}
                      className="rounded-lg p-1.5 text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Saved Diagnoses */}
        <div className="mt-5">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
            <FileText className="h-3.5 w-3.5" />
            Saved Diagnoses ({records.length})
          </h3>

          {records.length === 0 ? (
            <p className="mt-1.5 rounded-xl bg-white p-3 text-xs text-slate-500">
              No saved diagnoses yet. Tap &ldquo;Save Log&rdquo; on any result.
            </p>
          ) : (
            <div className="mt-2 space-y-2">
              {records.map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white p-3"
                >
                  <button
                    type="button"
                    onClick={() => onOpenRecord(rec)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-xs font-bold text-slate-900">
                      {rec.diagnosis.primaryCondition.name}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      {rec.plot.crop.toUpperCase()} · {rec.plot.district} ·{" "}
                      {rec.plot.landSize} {rec.plot.landUnit} ·{" "}
                      {new Date(rec.createdAt).toLocaleDateString()}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRecord(rec.id)}
                    className="rounded-lg p-1.5 text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
