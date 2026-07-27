import { db } from "../db";
import type { Exercise } from "../db/schema";

const MUSCLE_GROUP_TAGS: Record<string, string[]> = {
  shoulders: ["shoulders"],
  chest: ["chest"],
  triceps: ["triceps"],
  biceps: ["biceps"],
  back: ["back"],
  traps: ["traps"],
  "rear-delts": ["reardelt", "shoulders"],
  legs: ["legs"],
  hamstrings: ["hamstring", "legs"],
  calves: ["calves", "legs"],
  forearms: ["forearms", "grip"],
  core: ["core", "abs"],
  neck: ["neck"],
  cardio: ["cardio"],
  mobility: ["mobility"],
  "shoulder-prehab": ["prehab", "shoulders"],
  "leg-prehab": ["prehab", "legs"],
  fallback: ["fallback"],
};

const NAME_KEYWORD_TAGS: [RegExp, string[]][] = [
  [/pull-?up|chin-?up/i, ["pullup"]],
  [/yoga|flow|stretch|pose/i, ["yoga", "stretch"]],
  [/squat/i, ["squat"]],
  [/curl/i, ["curl"]],
  [/press/i, ["press"]],
  [/\brow\b/i, ["row"]],
  [/dip/i, ["dip"]],
  [/carry/i, ["carry"]],
  [/plank|ab wheel|crunch|leg raise/i, ["core"]],
  [/deadlift|good morning|hip extension/i, ["hinge"]],
  [/lunge|split squat/i, ["unilateral"]],
  [/calf/i, ["calves"]],
  [/face pull|band pull|rear-delt|dislocate/i, ["shoulderhealth"]],
];

/** Inferred, deterministic hashtags from existing category/muscle/name/type/caution data — no manual pass needed. */
export function inferHashtags(exercise: Exercise): string[] {
  const tags = new Set<string>();

  for (const t of MUSCLE_GROUP_TAGS[exercise.muscleGroup] ?? []) tags.add(t);
  if (exercise.category === "mobility") tags.add("mobility");
  if (exercise.category === "cardio") tags.add("cardio");

  for (const [pattern, keywordTags] of NAME_KEYWORD_TAGS) {
    if (pattern.test(exercise.nameEn)) keywordTags.forEach((t) => tags.add(t));
  }

  if (exercise.hamstringCaution) tags.add("hamstring");
  if (exercise.shoulderCaution) tags.add("shoulder");
  if (exercise.hamstringCaution || exercise.shoulderCaution) tags.add("caution");

  if (exercise.loggableType === "duration") tags.add("hold");
  if (exercise.loggableType === "completion") tags.add("flow");

  if (exercise.fieldLabels[0] === "Added weight (kg)" || exercise.equipment?.toLowerCase().includes("bodyweight")) {
    tags.add("bodyweight");
  }

  return Array.from(tags);
}

/** Idempotent startup backfill — only tags exercises that don't have hashtags yet. */
export async function backfillExerciseHashtags(): Promise<void> {
  const exercises = await db.exercises.toArray();
  for (const ex of exercises) {
    if (ex.hashtags != null) continue;
    await db.exercises.update(ex.id!, { hashtags: inferHashtags(ex) });
  }
}
