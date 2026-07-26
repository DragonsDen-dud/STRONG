import { useEffect } from "react";
import { useSessionStore } from "../store/sessionStore";
import { notifyRestComplete } from "../lib/notifications";

/**
 * No-UI, always-mounted watcher: fires the "rest complete" side effects (clearing the
 * timer, best-effort notification while backgrounded) regardless of which screen is
 * currently displayed. The visible countdown lives in RestTimer / WorkoutMiniBar.
 */
export default function RestTimerWatcher() {
  const restTimer = useSessionStore((s) => s.restTimer);
  const clearRest = useSessionStore((s) => s.clearRest);

  useEffect(() => {
    if (!restTimer) return;

    function checkDone() {
      const current = useSessionStore.getState().restTimer;
      if (!current) return;
      const elapsedSec = (Date.now() - current.startedAt) / 1000;
      if (elapsedSec >= current.durationSec) {
        if (document.visibilityState === "hidden") notifyRestComplete(current.exerciseLabel);
        clearRest();
      }
    }

    checkDone();
    const id = setInterval(checkDone, 1000);
    document.addEventListener("visibilitychange", checkDone);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", checkDone);
    };
  }, [restTimer, clearRest]);

  return null;
}
