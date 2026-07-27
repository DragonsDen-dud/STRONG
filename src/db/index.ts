import Dexie, { type Table } from "dexie";
import type { Exercise, Routine, Session, SetEntry, BodyLogEntry, Settings, Mesocycle, HamstringProtocolState, KvEntry } from "./schema";

export class StrongLogDB extends Dexie {
  exercises!: Table<Exercise, number>;
  routines!: Table<Routine, number>;
  sessions!: Table<Session, number>;
  sets!: Table<SetEntry, number>;
  bodyLog!: Table<BodyLogEntry, number>;
  settings!: Table<Settings, string>;
  mesocycle!: Table<Mesocycle, string>;
  hamstringProtocol!: Table<HamstringProtocolState, string>;
  kv!: Table<KvEntry, string>;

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
    // v2 is purely additive: two new tables, no changes to existing stores/indexes,
    // so upgrading never touches already-logged data.
    this.version(2).stores({
      exercises: "++id, category, muscleGroup",
      routines: "++id, key",
      sessions: "++id, date, routineKey",
      sets: "++id, sessionId, exerciseId, date, [exerciseId+date]",
      bodyLog: "++id, date",
      settings: "id",
      mesocycle: "id",
      hamstringProtocol: "id",
    });
    // v3 adds one new table (the Zustand active-workout-mode persist adapter) — additive only.
    this.version(3).stores({
      exercises: "++id, category, muscleGroup",
      routines: "++id, key",
      sessions: "++id, date, routineKey",
      sets: "++id, sessionId, exerciseId, date, [exerciseId+date]",
      bodyLog: "++id, date",
      settings: "id",
      mesocycle: "id",
      hamstringProtocol: "id",
      kv: "key",
    });
  }
}

export const db = new StrongLogDB();

export async function ensureSettings(): Promise<Settings> {
  const existing = await db.settings.get("app");
  if (existing) return existing;
  const defaults: Settings = { id: "app", units: "kg", language: "en", hasRequestedPersist: false, feedbackLoopEnabled: false };
  await db.settings.put(defaults);
  return defaults;
}

export async function ensureMesocycle(): Promise<Mesocycle> {
  const existing = await db.mesocycle.get("current");
  if (existing) return existing;
  const defaults: Mesocycle = {
    id: "current",
    blockStartDate: new Date().toISOString().slice(0, 10),
    currentWeek: 1,
    totalWeeks: 6,
    phaseOverride: null,
  };
  await db.mesocycle.put(defaults);
  return defaults;
}

export async function ensureHamstringProtocol(): Promise<HamstringProtocolState> {
  const existing = await db.hamstringProtocol.get("current");
  if (existing) return existing;
  const defaults: HamstringProtocolState = {
    id: "current",
    currentStage: 1,
    stageConfirmations: {},
    flagged: false,
  };
  await db.hamstringProtocol.put(defaults);
  return defaults;
}
