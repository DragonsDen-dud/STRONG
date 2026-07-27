import { db } from "../db";
import type { Routine } from "../db/schema";
import { saveCustomTemplate } from "./customWorkout";

/**
 * A "custom collection" (Tier N) is just a saved custom-workout template (Tier C) — same
 * mechanism, same Routine row shape, so it's a first-class startable session on Home the
 * moment it exists. The only difference is how it's built: incrementally, one exercise at a
 * time from the Master Gallery, rather than assembled all at once in the builder.
 */
export async function getCustomCollections(): Promise<Routine[]> {
  const all = await db.routines.toArray();
  return all.filter((r) => r.key.startsWith("custom-"));
}

/** Adds an exercise to an existing collection, deduping if it's already there. */
export async function addExerciseToCollection(routineId: number, exerciseId: number): Promise<void> {
  const routine = await db.routines.get(routineId);
  if (!routine) return;
  if (routine.exerciseIds.includes(exerciseId)) return;
  await db.routines.update(routineId, { exerciseIds: [...routine.exerciseIds, exerciseId] });
}

/** Creates a brand-new collection seeded with one exercise. */
export async function createCollectionWithExercise(nameEn: string, nameRu: string, exerciseId: number): Promise<Routine> {
  return saveCustomTemplate(nameEn, nameRu.trim() || nameEn, [exerciseId]);
}
