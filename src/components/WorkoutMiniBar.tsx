import { useLocation, useNavigate } from "react-router-dom";
import { useSessionStore } from "../store/sessionStore";
import { useElapsedSeconds, formatDuration } from "../lib/useElapsed";

export default function WorkoutMiniBar() {
  const hasHydrated = useSessionStore((s) => s._hasHydrated);
  const sessionStatus = useSessionStore((s) => s.sessionStatus);
  const session = useSessionStore((s) => s.session);
  const restTimer = useSessionStore((s) => s.restTimer);
  const navigate = useNavigate();
  const location = useLocation();

  const elapsed = useElapsedSeconds(session?.startedAt ?? null);
  const restElapsed = useElapsedSeconds(restTimer?.startedAt ?? null);

  if (!hasHydrated || sessionStatus !== "active" || !session) return null;

  const sessionPath = `/session/${session.sessionId}`;
  if (location.pathname === sessionPath) return null; // already there, no need for the bar

  const restRemaining = restTimer ? restTimer.durationSec - restElapsed : null;

  return (
    <button
      onClick={() => navigate(sessionPath)}
      className="flex min-h-[56px] w-full items-center justify-between border-t border-slate-800 bg-accent px-4 py-2.5 text-left text-white active:bg-accent-light"
      aria-label={`Resume active workout: ${session.routineLabel}, ${formatDuration(elapsed)} elapsed`}
    >
      <div>
        <p className="text-sm font-semibold">{session.routineLabel}</p>
        <p className="text-xs opacity-90 tabular-nums">{formatDuration(elapsed)} elapsed</p>
      </div>
      {restRemaining != null && (
        <div className="rounded-full bg-black/20 px-3 py-1 text-xs font-semibold tabular-nums">
          {restRemaining > 0 ? `Rest ${formatDuration(restRemaining)}` : "Rest done"}
        </div>
      )}
      <span className="text-xs font-semibold opacity-90">Resume ›</span>
    </button>
  );
}
