import { db } from "../db";
import type { Routine, Exercise } from "../db/schema";
import { getPreviousSets, suggestNextSet } from "./progression";
import { useSessionStore } from "../store/sessionStore";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export interface RoutineSelection {
  /** exercises to include — the union already merged/deduped by the caller for multi-select focus variants */
  exerciseIds: number[];
  /** e.g. "Shoulders priority" or "Shoulders priority + Chest priority" for a combined multi-select pick */
  variantLabel?: string;
  variantKey?: string;
}

async function createSessionWithExercises(
  routineKey: string,
  routineLabel: string,
  exerciseIds: number[],
  variantKey?: string
): Promise<number> {
  const date = todayIso();

  const sessionId = await db.transaction("rw", db.sessions, db.sets, db.exercises, async () => {
    const id = await db.sessions.add({
      date,
      routineKey,
      routineLabel,
      variantKey,
      startedAt: new Date().toISOString(),
    });

    let order = 0;
    for (const exerciseId of exerciseIds) {
      const exercise = await db.exercises.get(exerciseId);
      if (!exercise) continue;
      const previous = await getPreviousSets(exerciseId, date);
      const suggestion = suggestNextSet(exercise, previous, 0);
      await db.sets.add({
        sessionId: id,
        exerciseId,
        date,
        order: order++,
        setIndex: 1,
        primary: suggestion.primary,
        secondary: suggestion.secondary,
        tertiary: suggestion.tertiary,
        completed: false,
      });
    }
    return id;
  });

  useSessionStore.getState().startSession(sessionId, routineLabel);
  return sessionId;
}

export async function createSessionFromRoutine(routine: Routine, selection?: RoutineSelection): Promise<number> {
  const exerciseIds = selection?.exerciseIds ?? routine.exerciseIds;
  const routineLabel = selection?.variantLabel ? `${routine.nameEn} — ${selection.variantLabel}` : routine.nameEn;
  return createSessionWithExercises(routine.key, routineLabel, exerciseIds, selection?.variantKey);
}

/** Ad-hoc "+ Custom Workout" session — not tied to a persisted Routine unless the caller also saved a template. */
export async function createCustomSession(exerciseIds: number[], label: string): Promise<number> {
  return createSessionWithExercises("custom", label.trim() || "Custom Workout", exerciseIds);
}

export async function addSetRow(sessionId: number, exercise: Exercise): Promise<number> {
  const session = await db.sessions.get(sessionId);
  if (!session) throw new Error("Session not found");

  const existing = await db.sets.where({ sessionId, exerciseId: exercise.id! }).sortBy("setIndex");
  const previous = await getPreviousSets(exercise.id!, session.date);
  const nextIndex = existing.length + 1;
  const suggestion = existing.length > 0 ? null : suggestNextSet(exercise, previous, nextIndex - 1);
  const last = existing[existing.length - 1];

  return db.sets.add({
    sessionId,
    exerciseId: exercise.id!,
    date: session.date,
    order: existing.length > 0 ? Math.max(...existing.map((s) => s.order)) + 1 : 0,
    setIndex: nextIndex,
    primary: last ? last.primary : suggestion?.primary ?? null,
    secondary: last ? last.secondary : suggestion?.secondary ?? null,
    tertiary: last ? last.tertiary : suggestion?.tertiary ?? null,
    completed: false,
  });
}

export async function finishSession(sessionId: number): Promise<void> {
  await db.sessions.update(sessionId, { finishedAt: new Date().toISOString() });
  useSessionStore.getState().finishSession();
}

/** Deletes an in-progress session and all its sets outright — the explicit "Discard Workout" action. */
export async function discardSession(sessionId: number): Promise<void> {
  await db.transaction("rw", db.sessions, db.sets, async () => {
    await db.sets.where("sessionId").equals(sessionId).delete();
    await db.sessions.delete(sessionId);
  });
  useSessionStore.getState().discardSession();
}

/**
 * Reassigns every set already logged for `oldExerciseId` in this session to `newExerciseId`,
 * carrying over the exact weights/reps/RIR/completion state — the "swap exercise" action.
 */
export async function swapExercise(sessionId: number, oldExerciseId: number, newExerciseId: number): Promise<void> {
  await db.sets.where({ sessionId, exerciseId: oldExerciseId }).modify({ exerciseId: newExerciseId });
}

/** Adds a brand-new exercise to an already-running session, appended after all existing exercises. */
export async function addExerciseToSession(sessionId: number, exercise: Exercise): Promise<void> {
  const session = await db.sessions.get(sessionId);
  if (!session) throw new Error("Session not found");

  const allSets = await db.sets.where("sessionId").equals(sessionId).toArray();
  const maxOrder = allSets.length > 0 ? Math.max(...allSets.map((s) => s.order)) : -1;
  const previous = await getPreviousSets(exercise.id!, session.date);
  const suggestion = suggestNextSet(exercise, previous, 0);

  await db.sets.add({
    sessionId,
    exerciseId: exercise.id!,
    date: session.date,
    order: maxOrder + 1,
    setIndex: 1,
    primary: suggestion.primary,
    secondary: suggestion.secondary,
    tertiary: suggestion.tertiary,
    completed: false,
  });
}

/** Whether this session is backed by a persisted Routine — ad-hoc custom sessions with no saved template have nothing to "add permanently" to. */
export async function canAddPermanently(sessionId: number): Promise<boolean> {
  const session = await db.sessions.get(sessionId);
  if (!session) return false;
  const routine = await db.routines.where("key").equals(session.routineKey).first();
  return !!routine;
}

/**
 * Appends the exercise to the routine's (and, if this session used a focus variant, each
 * selected variant's) exerciseIds so it shows up in every future session of this type too.
 */
export async function addExercisePermanently(sessionId: number, exerciseId: number): Promise<void> {
  const session = await db.sessions.get(sessionId);
  if (!session) return;
  const routine = await db.routines.where("key").equals(session.routineKey).first();
  if (!routine) return;

  if (session.variantKey && routine.variants?.length) {
    const selectedKeys = session.variantKey.split("+");
    const updatedVariants = routine.variants.map((v) =>
      selectedKeys.includes(v.key) && !v.exerciseIds.includes(exerciseId)
        ? { ...v, exerciseIds: [...v.exerciseIds, exerciseId] }
        : v
    );
    const newRoutineExerciseIds = routine.exerciseIds.includes(exerciseId)
      ? routine.exerciseIds
      : [...routine.exerciseIds, exerciseId];
    await db.routines.update(routine.id!, { variants: updatedVariants, exerciseIds: newRoutineExerciseIds });
  } else if (!routine.exerciseIds.includes(exerciseId)) {
    await db.routines.update(routine.id!, { exerciseIds: [...routine.exerciseIds, exerciseId] });
  }
}

/** Latest finished session per routineKey, for deciding whether a "repeat last" shortcut applies. */
export async function getLastFinishedSessionsByRoutine(): Promise<Record<string, { id: number; date: string }>> {
  const sessions = await db.sessions.filter((s) => Boolean(s.finishedAt)).toArray();
  const latest: Record<string, { id: number; date: string }> = {};
  for (const s of sessions) {
    const current = latest[s.routineKey];
    if (!current || s.date > current.date) {
      latest[s.routineKey] = { id: s.id!, date: s.date };
    }
  }
  return latest;
}

/**
 * Recreates the most recent finished session for this routine key with the exact same
 * weights/reps (no double-progression suggestion) — for days you want to match, not progress.
 */
export async function repeatLastSession(routineKey: string): Promise<number | null> {
  const candidates = await db.sessions.filter((s) => s.routineKey === routineKey && Boolean(s.finishedAt)).toArray();
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => (a.date < b.date ? 1 : -1));
  const last = candidates[0];
  const lastSets = await db.sets.where("sessionId").equals(last.id!).sortBy("order");
  const date = todayIso();

  const sessionId = await db.transaction("rw", db.sessions, db.sets, async () => {
    const id = await db.sessions.add({
      date,
      routineKey: last.routineKey,
      routineLabel: last.routineLabel,
      variantKey: last.variantKey,
      startedAt: new Date().toISOString(),
    });
    for (const s of lastSets) {
      await db.sets.add({
        sessionId: id,
        exerciseId: s.exerciseId,
        date,
        order: s.order,
        setIndex: s.setIndex,
        primary: s.primary,
        secondary: s.secondary,
        tertiary: s.tertiary,
        completed: false,
      });
    }
    return id;
  });

  useSessionStore.getState().startSession(sessionId, last.routineLabel);
  return sessionId;
}
