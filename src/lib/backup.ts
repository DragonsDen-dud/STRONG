import { db } from "../db";
import type { Exercise, Routine, Session, SetEntry, BodyLogEntry, Settings } from "../db/schema";

interface BackupPayload {
  version: 1;
  exportedAt: string;
  exercises: Exercise[];
  routines: Routine[];
  sessions: Session[];
  sets: SetEntry[];
  bodyLog: BodyLogEntry[];
  settings: Settings[];
}

export async function buildJsonBackup(): Promise<string> {
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    exercises: await db.exercises.toArray(),
    routines: await db.routines.toArray(),
    sessions: await db.sessions.toArray(),
    sets: await db.sets.toArray(),
    bodyLog: await db.bodyLog.toArray(),
    settings: await db.settings.toArray(),
  };
  return JSON.stringify(payload, null, 2);
}

export function downloadJsonBackup(json: string): void {
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `strong-log-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function restoreFromJsonBackup(json: string): Promise<void> {
  const payload = JSON.parse(json) as BackupPayload;
  if (payload.version !== 1) throw new Error("Unsupported backup version");

  await db.transaction("rw", [db.exercises, db.routines, db.sessions, db.sets, db.bodyLog, db.settings], async () => {
    await Promise.all([
      db.exercises.clear(),
      db.routines.clear(),
      db.sessions.clear(),
      db.sets.clear(),
      db.bodyLog.clear(),
      db.settings.clear(),
    ]);
    await db.exercises.bulkAdd(payload.exercises);
    await db.routines.bulkAdd(payload.routines);
    await db.sessions.bulkAdd(payload.sessions);
    await db.sets.bulkAdd(payload.sets);
    await db.bodyLog.bulkAdd(payload.bodyLog);
    await db.settings.bulkAdd(payload.settings);
  });
}
