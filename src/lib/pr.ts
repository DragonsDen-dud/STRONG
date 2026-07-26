import { db } from "../db";

/**
 * Detects a new best "weight x reps" combo for a strength exercise. Uses the simple
 * volume-load proxy (weight * reps) against every other completed set ever logged
 * for that exercise. Call this right after marking a set completed.
 */
export async function checkForPR(
  exerciseId: number,
  completedSetId: number,
  primary: number | null,
  secondary: number | null
): Promise<boolean> {
  if (primary == null || secondary == null || primary <= 0 || secondary <= 0) return false;
  const score = primary * secondary;

  const priorSets = await db.sets
    .where("exerciseId")
    .equals(exerciseId)
    .and((s) => s.completed && s.id !== completedSetId && s.primary != null && s.secondary != null)
    .toArray();

  const priorBest = priorSets.reduce((max, s) => Math.max(max, (s.primary ?? 0) * (s.secondary ?? 0)), 0);
  return score > priorBest;
}
