import type { Session } from "../db/schema";

interface Props {
  session: Session;
  /** true if this session is the one currently tracked as "live" in the session store */
  isLiveSession: boolean;
  /** true if some session (possibly a different one) is already active — blocks starting a new one via Restart */
  hasActiveSession: boolean;
  onContinue: () => void;
  onResume: () => void;
  onRestart: () => void;
  onDelete: () => void;
  onCancel: () => void;
}

export default function SessionActionsSheet({
  session,
  isLiveSession,
  hasActiveSession,
  onContinue,
  onResume,
  onRestart,
  onDelete,
  onCancel,
}: Props) {
  const isFinished = Boolean(session.finishedAt);

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/60" onClick={onCancel}>
      <div
        className="w-full rounded-t-3xl bg-slate-900 p-5"
        style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-700" />
        <h2 className="mb-1 text-lg font-bold">{session.routineLabel}</h2>
        <p className="mb-4 text-sm text-slate-500">{session.date}</p>

        <div className="flex flex-col gap-2">
          {!isFinished && isLiveSession && (
            <button
              onClick={onContinue}
              className="min-h-[52px] w-full rounded-2xl bg-accent text-base font-bold text-white active:bg-accent-light"
            >
              Continue Workout
            </button>
          )}
          {!isFinished && !isLiveSession && (
            <div>
              <button
                onClick={onResume}
                disabled={hasActiveSession}
                className="min-h-[52px] w-full rounded-2xl bg-accent text-base font-bold text-white active:bg-accent-light disabled:opacity-40"
              >
                Resume Workout
              </button>
              {hasActiveSession && (
                <p className="mt-1.5 text-xs text-slate-500">
                  Finish or discard your other in-progress workout first.
                </p>
              )}
            </div>
          )}
          {isFinished && (
            <button
              onClick={onContinue}
              className="min-h-[52px] w-full rounded-2xl bg-accent text-base font-bold text-white active:bg-accent-light"
            >
              View / Edit
            </button>
          )}
          {isFinished && (
            <div>
              <button
                onClick={onRestart}
                disabled={hasActiveSession}
                className="min-h-[52px] w-full rounded-2xl bg-slate-800 text-sm font-semibold text-slate-200 active:bg-slate-700 disabled:opacity-40"
              >
                Restart (same exercises, today)
              </button>
              {hasActiveSession && (
                <p className="mt-1.5 text-xs text-slate-500">
                  Finish or discard your in-progress workout first.
                </p>
              )}
            </div>
          )}
          <button
            onClick={onDelete}
            className="min-h-[52px] w-full rounded-2xl bg-rose-950 text-sm font-semibold text-rose-300 active:bg-rose-900"
          >
            Delete
          </button>
          <button onClick={onCancel} className="mt-1 min-h-[44px] w-full rounded-xl text-center text-sm text-slate-400">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
