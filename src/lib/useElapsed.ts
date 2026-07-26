import { useEffect, useState } from "react";

/**
 * Live elapsed-seconds counter computed as Date.now() - startedAt on every render —
 * never an incremented counter, so it can't drift under background timer throttling.
 * Ticks ~1x/sec while the tab is visible and recomputes immediately when it becomes visible again.
 */
export function useElapsedSeconds(startedAt: number | null): number {
  const [, forceTick] = useState(0);

  useEffect(() => {
    if (startedAt == null) return;
    const id = setInterval(() => forceTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  useEffect(() => {
    if (startedAt == null) return;
    function handleVisibility() {
      if (document.visibilityState === "visible") forceTick((t) => t + 1);
    }
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [startedAt]);

  if (startedAt == null) return 0;
  return Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
}

export function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
