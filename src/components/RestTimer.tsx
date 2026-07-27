import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { useSessionStore } from "../store/sessionStore";
import { useElapsedSeconds } from "../lib/useElapsed";
import { getRestRationale } from "../lib/restRationale";

export default function RestTimer() {
  const restTimer = useSessionStore((s) => s.restTimer);
  const adjustRest = useSessionStore((s) => s.adjustRest);
  const clearRest = useSessionStore((s) => s.clearRest);

  const exercise = useLiveQuery(
    () => (restTimer ? db.exercises.get(restTimer.exerciseId) : undefined),
    [restTimer?.exerciseId]
  );

  const elapsed = useElapsedSeconds(restTimer?.startedAt ?? null);
  if (!restTimer) return null;

  const remaining = Math.max(0, restTimer.durationSec - elapsed);
  if (remaining <= 0) return null;

  const mm = Math.floor(remaining / 60);
  const ss = remaining % 60;
  const rationale = exercise ? getRestRationale(exercise, restTimer.lastOutcome) : "";

  return (
    <div className="fixed inset-x-0 bottom-24 z-30 mx-auto w-fit rounded-3xl bg-slate-900/95 px-6 py-4 text-center shadow-xl ring-1 ring-slate-700">
      <p className="text-5xl font-extrabold tabular-nums leading-none">
        {mm}:{ss.toString().padStart(2, "0")}
      </p>
      <p className="mt-1.5 text-sm text-slate-400">rest — {restTimer.exerciseLabel}</p>
      {rationale && <p className="mt-0.5 text-xs text-slate-500">{rationale}</p>}
      <div className="mt-3 flex items-center justify-center gap-2">
        <button
          onClick={() => adjustRest(-15)}
          className="min-h-[44px] min-w-[44px] rounded-full bg-slate-800 px-2 text-xs font-medium"
          aria-label="Subtract 15 seconds from rest timer"
        >
          −15s
        </button>
        <button
          onClick={() => adjustRest(15)}
          className="min-h-[44px] min-w-[44px] rounded-full bg-slate-800 px-2 text-xs font-medium"
          aria-label="Add 15 seconds to rest timer"
        >
          +15s
        </button>
        <button
          onClick={() => clearRest()}
          className="min-h-[44px] min-w-[44px] rounded-full bg-slate-800 px-2 text-xs font-medium"
          aria-label="Skip rest timer"
        >
          skip
        </button>
      </div>
    </div>
  );
}
