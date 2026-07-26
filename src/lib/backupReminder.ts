import { db, ensureSettings } from "../db";

const REMINDER_THRESHOLD_DAYS = 14;

function daysBetween(a: Date, b: Date): number {
  return Math.floor((b.getTime() - a.getTime()) / 86_400_000);
}

/**
 * Returns a reminder message when a backup is overdue, or null when nothing to show.
 * Read-only (safe to call from useLiveQuery) — does not create the settings row.
 */
export async function getBackupReminder(now = new Date()): Promise<string | null> {
  const settings = await db.settings.get("app");

  if (settings?.lastBackupAt) {
    const days = daysBetween(new Date(settings.lastBackupAt), now);
    if (days >= REMINDER_THRESHOLD_DAYS) {
      return `Back up your data — last export was ${days} days ago.`;
    }
    return null;
  }

  // Never backed up: only nag once there's meaningful history at risk.
  const earliest = await db.sessions.orderBy("date").first();
  if (!earliest) return null;
  const days = daysBetween(new Date(earliest.date), now);
  if (days >= REMINDER_THRESHOLD_DAYS) {
    return "Back up your data — you've never exported a backup.";
  }
  return null;
}

export async function recordBackupDone(): Promise<void> {
  await ensureSettings();
  await db.settings.update("app", { lastBackupAt: new Date().toISOString() });
}
