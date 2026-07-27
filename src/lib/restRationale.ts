import type { Exercise } from "../db/schema";

export type SetOutcome = "easy" | "ok" | "hard" | "failed";

/**
 * Static, pre-written rest-duration rationale — a small lookup, not generated text.
 * Keyed by exercise category (compound vs isolation) and, when the feedback loop is on,
 * by the just-logged set's outcome.
 */
export function getRestRationale(exercise: Exercise, lastOutcome?: SetOutcome): string {
  if (lastOutcome === "hard" || lastOutcome === "failed") {
    return "5 min — longer rest after a hard set aids full recovery";
  }
  if (exercise.category !== "strength") return "";
  if (exercise.isCompound) return "2–3 min — full recovery for heavy compound work";
  return "60–90s — enough for isolation work, keeps density up";
}
