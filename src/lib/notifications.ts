export function requestNotificationPermission(): void {
  if (typeof Notification === "undefined") return;
  if (Notification.permission === "default") {
    Notification.requestPermission().catch(() => {});
  }
}

export function notifyRestComplete(exerciseLabel: string): void {
  if (typeof Notification === "undefined") return;
  if (Notification.permission !== "granted") return;
  try {
    new Notification("Rest complete", { body: `Time for your next set: ${exerciseLabel}`, tag: "rest-complete" });
  } catch {
    // e.g. not supported from this context — ignore, it's best-effort
  }
}
