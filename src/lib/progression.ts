import { db } from "../db";
import type { Exercise, SetEntry } from "../db/schema";

export interface PreviousSetInfo {
  date: string;
  sets: SetEntry[];
}

export interface Suggestion {
  primary: number | null;
  secondary: number | null;
  tertiary: number | null;
  /** true when the suggestion is "beat last time" (hit top of range last time, bump the load) */
  isProgression: boolean;
  label: string;
}

/** Finds the most recent completed session's sets for this exercise, before (or on) `beforeDate`. */
export async function getPreviousSets(exerciseId: number, beforeDate: string): Promise<PreviousSetInfo | null> {
  const rows = await db.sets
    .where("[exerciseId+date]")
    .between([exerciseId, ""], [exerciseId, beforeDate], true, false)
    .and((s) => s.completed)
    .toArray();

  if (rows.length === 0) return null;

  const lastDate = rows.reduce((max, r) => (r.date > max ? r.date : max), rows[0].date);
  const sets = rows.filter((r) => r.date === lastDate).sort((a, b) => a.setIndex - b.setIndex);
  return { date: lastDate, sets };
}

/**
 * Double-progression heuristic: if every working set last session hit the top of the
 * exercise's rep range, suggest adding the increment and dropping back to the bottom
 * of the range. Otherwise suggest the same weight and beating the reps by one, capped
 * at the top of the range.
 */
export function suggestNextSet(exercise: Exercise, previous: PreviousSetInfo | null, setIndex: number): Suggestion {
  if (!previous || previous.sets.length === 0) {
    return { primary: null, secondary: null, tertiary: null, isProgression: false, label: "No previous data" };
  }

  const prevSet = previous.sets[setIndex] ?? previous.sets[previous.sets.length - 1];

  if (exercise.category !== "strength" || exercise.repRangeHigh == null || exercise.repRangeLow == null) {
    return {
      primary: prevSet.primary,
      secondary: prevSet.secondary,
      tertiary: prevSet.tertiary,
      isProgression: false,
      label: "Same as last time",
    };
  }

  const allHitTop = previous.sets.every((s) => (s.secondary ?? 0) >= exercise.repRangeHigh!);
  const increment = exercise.incrementKg ?? 2.5;

  if (allHitTop) {
    return {
      primary: (prevSet.primary ?? 0) + increment,
      secondary: exercise.repRangeLow,
      tertiary: prevSet.tertiary,
      isProgression: true,
      label: `Beat last time: +${increment}kg`,
    };
  }

  const nextReps = Math.min((prevSet.secondary ?? exercise.repRangeLow) + 1, exercise.repRangeHigh);
  return {
    primary: prevSet.primary,
    secondary: nextReps,
    tertiary: prevSet.tertiary,
    isProgression: false,
    label: "Beat last time: +1 rep",
  };
}
