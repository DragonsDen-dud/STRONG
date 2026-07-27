import { db } from "../db";
import type { SetEntry } from "../db/schema";

export interface ExerciseCompletion {
  exerciseId: number;
  nameEn: string;
  pct: number;
}

export interface SessionCompletion {
  /** average completion % across all qualifying sets in the session; null if nothing qualifies */
  overallPct: number | null;
  byExercise: ExerciseCompletion[];
}

function pctFor(set: SetEntry): number {
  return ((set.secondary ?? 0) / set.targetReps!) * 100;
}

/**
 * Average "actual reps / target reps" completion across a session's qualifying sets — only
 * completed sets on sets×reps×weight-type strength exercises with an explicit target (Tier I).
 * Duration/completion-type entries and exercises without a target are excluded, same exclusion
 * already used for the volume dashboard and the Tier G feedback loop.
 */
export async function computeSessionCompletion(sessionId: number): Promise<SessionCompletion> {
  const [sets, exercises] = await Promise.all([db.sets.where("sessionId").equals(sessionId).toArray(), db.exercises.toArray()]);
  const exerciseById = new Map(exercises.map((e) => [e.id!, e]));

  const qualifying = sets.filter((s) => {
    if (!s.completed || s.targetReps == null || s.targetReps <= 0) return false;
    const ex = exerciseById.get(s.exerciseId);
    return Boolean(ex && ex.category === "strength" && (ex.loggableType ?? "sets") === "sets");
  });

  if (qualifying.length === 0) return { overallPct: null, byExercise: [] };

  const overallPct = qualifying.reduce((sum, s) => sum + pctFor(s), 0) / qualifying.length;

  const byExerciseMap = new Map<number, number[]>();
  for (const s of qualifying) {
    const arr = byExerciseMap.get(s.exerciseId) ?? [];
    arr.push(pctFor(s));
    byExerciseMap.set(s.exerciseId, arr);
  }

  const byExercise = Array.from(byExerciseMap.entries()).map(([exerciseId, pcts]) => ({
    exerciseId,
    nameEn: exerciseById.get(exerciseId)?.nameEn ?? "Unknown",
    pct: pcts.reduce((a, b) => a + b, 0) / pcts.length,
  }));

  return { overallPct, byExercise };
}
