export type ExerciseCategory = "strength" | "cardio" | "mobility";

/** How a just-completed set felt, self-reported — drives the Tier G feedback loop (rest length + next set's pre-fill). */
export type SetOutcome = "easy" | "ok" | "hard" | "failed";

/**
 * How this exercise is logged: "sets" is the existing weight/reps/RIR-style structure; "duration"
 * logs a hold/effort length in seconds instead of reps; "completion" is a single done/not-done
 * checkmark for flows that aren't meaningfully countable. Absent means "sets" (pre-Tier-H rows).
 */
export type LoggableType = "sets" | "duration" | "completion";

export interface Exercise {
  id?: number;
  nameEn: string;
  nameRu: string;
  category: ExerciseCategory;
  muscleGroup: string;
  priority?: boolean;
  repRangeLow?: number;
  repRangeHigh?: number;
  /** smallest sensible load jump once the rep range is beaten, e.g. 2.5 for isolation, 5 for compounds */
  incrementKg?: number;
  defaultRestSec: number;
  /** labels for the three loggable numeric fields, adapted per category */
  fieldLabels: readonly [string, string, string];
  notes?: string;
  /** equipment/movement tags for the swap picker; backfilled onto existing rows at startup */
  equipment?: string;
  movementPattern?: string;
  /** compound (multi-joint) vs isolation — drives the rest-timer rationale caption */
  isCompound?: boolean;
  /** user-set weight goal in kg for strength exercises; null means explicitly cleared, undefined means never set */
  targetWeightKg?: number | null;
  loggableType?: LoggableType;
  /** step-by-step technique, common mistakes, coaching cues, and hypertrophy rationale for the exercise library's info view */
  executionSteps?: string;
  commonMistakes?: string;
  coachingCues?: string;
  hypertrophyNotes?: string;
  /** wired into the existing hamstring-protocol pain-toggle/gating system via isHamstringExercise(), not a parallel one */
  hamstringCaution?: boolean;
  /** surfaced as a caution note under the exercise name during logging, same pattern as existing informal caution notes */
  shoulderCaution?: boolean;
  /** true = imported but not attached to any routine/variant by default; browsable in the Master Exercise Gallery, addable via Tier D/C pickers */
  inGallery?: boolean;
  /** freeform hashtag-style tags (no leading #, e.g. "yoga", "pullup", "hamstring") — inferred at startup, filterable in the Master Gallery search */
  hashtags?: string[];
  /** nameEn of the composite flow/sequence this pose is a sub-movement of (e.g. "Morning Yoga / Mobility Flow"), so its identity as part of a flow isn't lost even though it's independently selectable */
  belongsToFlow?: string;
}

export interface Routine {
  id?: number;
  key: string;
  nameEn: string;
  nameRu: string;
  emoji: string;
  color: string;
  exerciseIds: number[];
  /** sub-choices shown before starting (e.g. Pool Protocol A/B, Warm-up Shoulder/Legs) */
  variants?: { key: string; nameEn: string; nameRu: string; exerciseIds: number[] }[];
  /** when true, variants are combinable focus tags (checkboxes, merged) rather than mutually exclusive alternatives */
  multiSelect?: boolean;
}

export interface Session {
  id?: number;
  date: string; // ISO date, e.g. 2026-07-25
  routineKey: string;
  routineLabel: string;
  variantKey?: string;
  startedAt: string; // ISO datetime
  finishedAt?: string;
  notes?: string;
  /** explicit duration override in minutes, editable after the session is finished; when set, takes precedence over the raw startedAt/finishedAt-derived duration everywhere it's displayed. The raw timestamps are kept as-is for reference. */
  durationOverrideMin?: number | null;
}

export interface SetEntry {
  id?: number;
  sessionId: number;
  exerciseId: number;
  date: string; // ISO date, denormalized from session for fast "previous" lookups
  order: number;
  setIndex: number; // 1-based position within this exercise for this session
  primary: number | null; // weight (kg) or distance (km)
  secondary: number | null; // reps or duration (min)
  tertiary: number | null; // RIR or avg HR
  completed: boolean;
  completedAt?: string;
  /** self-reported pain/cramp during this set; drives hamstring-protocol auto-flagging */
  painFlag?: boolean;
  painNote?: string;
  /** self-reported feel of this set (Tier G); only ever informs the NEXT set's suggested pre-fill, never rewrites this set's own logged values */
  outcome?: SetOutcome;
  /** explicit rep target for this set, distinct from the actual logged reps (secondary); editable by the user; null/undefined for exercises without a meaningful rep target (duration/completion types, or cardio) */
  targetReps?: number | null;
}

export interface BodyLogEntry {
  id?: number;
  date: string;
  weightKg?: number;
  waterL?: number;
  sleepHours?: number;
  proteinG?: number;
  calories?: number;
  notes?: string;
}

export interface Settings {
  id: "app";
  units: "kg" | "lb";
  language: "en" | "ru";
  hasRequestedPersist: boolean;
  lastBackupAt?: string; // ISO datetime of the last JSON backup download
  /** opt-in: prompts for how a set felt after completing it, and uses that to adjust the next set's pre-fill and rest length */
  feedbackLoopEnabled?: boolean;
}

export type MesocyclePhase = "ramp" | "peak" | "deload";

export interface Mesocycle {
  id: "current";
  blockStartDate: string; // ISO date the current block began
  currentWeek: number; // 1-based, within [1, totalWeeks]
  totalWeeks: number; // default 6
  /** manual override of the auto-derived phase; null/undefined = auto */
  phaseOverride?: MesocyclePhase | null;
}

export interface HamstringProtocolState {
  id: "current";
  currentStage: number; // 1-4
  /** stage number -> user confirmed this stage was pain-free */
  stageConfirmations: Record<number, boolean>;
  /** set true automatically when a pain-flagged set is logged against a hamstring exercise */
  flagged: boolean;
  flagNote?: string;
}

/** Generic key-value row backing the Zustand persist adapter (e.g. the active-workout-mode store). */
export interface KvEntry {
  key: string;
  value: string;
}
