import type { Exercise, SetOutcome } from "../db/schema";

interface SetValues {
  primary: number | null;
  secondary: number | null;
  tertiary: number | null;
}

/**
 * Adjusts a copied-forward set suggestion based on how the previous set in this session felt.
 * Only ever shapes the pre-filled default for a brand-new, not-yet-completed set — the outcome
 * is read from the prior set's own `outcome` field, and that prior set's logged values are
 * never touched here or anywhere else.
 */
export function applyFeedbackAdjustment(exercise: Exercise, base: SetValues, outcome: SetOutcome | undefined): SetValues {
  if (!outcome || outcome === "ok" || exercise.category !== "strength") return base;

  const increment = exercise.incrementKg ?? 2.5;

  if (outcome === "failed") {
    return {
      primary: base.primary != null ? Math.max(0, base.primary - increment) : base.primary,
      secondary: base.secondary != null ? Math.max(1, base.secondary - 2) : base.secondary,
      tertiary: base.tertiary,
    };
  }
  if (outcome === "hard") {
    return {
      primary: base.primary,
      secondary: base.secondary != null ? Math.max(1, base.secondary - 1) : base.secondary,
      tertiary: base.tertiary,
    };
  }
  // "easy" — nudge reps up a little, capped by the exercise's known rep range.
  const cap = exercise.repRangeHigh ?? Infinity;
  return {
    primary: base.primary,
    secondary: base.secondary != null ? Math.min(cap, base.secondary + 1) : base.secondary,
    tertiary: base.tertiary,
  };
}
