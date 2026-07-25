export type ExerciseCategory = "strength" | "cardio" | "mobility";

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
}

export interface BodyLogEntry {
  id?: number;
  date: string;
  weightKg: number;
  notes?: string;
}

export interface Settings {
  id: "app";
  units: "kg" | "lb";
  language: "en" | "ru";
  hasRequestedPersist: boolean;
}
