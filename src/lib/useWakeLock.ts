import { useEffect } from "react";
import { acquireWakeLock, releaseWakeLock } from "./wakeLock";

/** Keeps the screen on while `active` is true; re-acquires on visibility return since the OS releases it when backgrounded. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;

    acquireWakeLock();

    function handleVisibility() {
      if (document.visibilityState === "visible") acquireWakeLock();
    }
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      releaseWakeLock();
    };
  }, [active]);
}
