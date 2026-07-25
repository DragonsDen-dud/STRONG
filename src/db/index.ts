import Dexie, { type Table } from "dexie";
import type { Exercise, Routine, Session, SetEntry, BodyLogEntry, Settings } from "./schema";

export class StrongLogDB extends Dexie {
  exercises!: Table<Exercise, number>;
  routines!: Table<Routine, number>;
  sessions!: Table<Session, number>;
  sets!: Table<SetEntry, number>;
  bodyLog!: Table<BodyLogEntry, number>;
  settings!: Table<Settings, string>;

  constructor() {
    super("strong-log");
    this.version(1).stores({
      exercises: "++id, category, muscleGroup",
      routines: "++id, key",
      sessions: "++id, date, routineKey",
      sets: "++id, sessionId, exerciseId, date, [exerciseId+date]",
      bodyLog: "++id, date",
      settings: "id",
    });
  }
}

export const db = new StrongLogDB();

export async function ensureSettings(): Promise<Settings> {
  const existing = await db.settings.get("app");
  if (existing) return existing;
  const defaults: Settings = { id: "app", units: "kg", language: "en", hasRequestedPersist: false };
  await db.settings.put(defaults);
  return defaults;
}
