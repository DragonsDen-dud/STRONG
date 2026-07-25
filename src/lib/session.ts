import { db } from "../db";
import type { Routine, Exercise } from "../db/schema";
import { getPreviousSets, suggestNextSet } from "./progression";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function createSessionFromRoutine(
  routine: Routine,
  variant?: { key: string; nameEn: string; exerciseIds: number[] }
): Promise<number> {
  const date = todayIso();
  const exerciseIds = variant?.exerciseIds ?? routine.exerciseIds;
  const routineLabel = variant ? `${routine.nameEn} — ${variant.nameEn}` : routine.nameEn;

  const sessionId = await db.transaction("rw", db.sessions, db.sets, db.exercises, async () => {
    const id = await db.sessions.add({
      date,
      routineKey: routine.key,
      routineLabel,
      variantKey: variant?.key,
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

  return sessionId;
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
}
