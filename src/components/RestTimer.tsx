import { useSessionStore } from "../store/sessionStore";
import { useElapsedSeconds } from "../lib/useElapsed";

export default function RestTimer() {
  const restTimer = useSessionStore((s) => s.restTimer);
  const adjustRest = useSessionStore((s) => s.adjustRest);
  const clearRest = useSessionStore((s) => s.clearRest);

  const elapsed = useElapsedSeconds(restTimer?.startedAt ?? null);
  if (!restTimer) return null;

  const remaining = Math.max(0, restTimer.durationSec - elapsed);
  if (remaining <= 0) return null;

  const mm = Math.floor(remaining / 60);
  const ss = remaining % 60;

  return (
    <div className="fixed inset-x-0 bottom-24 z-30 mx-auto flex w-fit items-center gap-2 rounded-full bg-slate-900/95 px-4 py-3 shadow-xl ring-1 ring-slate-700">
      <span className="text-lg font-bold tabular-nums">
        {mm}:{ss.toString().padStart(2, "0")}
      </span>
      <span className="text-xs text-slate-400">rest — {restTimer.exerciseLabel}</span>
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
  );
}
