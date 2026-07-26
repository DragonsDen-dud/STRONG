let sentinel: WakeLockSentinel | null = null;

export function isWakeLockSupported(): boolean {
  return typeof navigator !== "undefined" && "wakeLock" in navigator;
}

export async function acquireWakeLock(): Promise<void> {
  if (!isWakeLockSupported()) return;
  try {
    sentinel = await navigator.wakeLock.request("screen");
  } catch {
    // permission denied, unsupported, or page not visible — non-fatal, just no lock
    sentinel = null;
  }
}

export async function releaseWakeLock(): Promise<void> {
  try {
    await sentinel?.release();
  } catch {
    // already released or unsupported — ignore
  } finally {
    sentinel = null;
  }
}
