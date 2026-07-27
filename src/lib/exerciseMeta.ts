import { db } from "../db";
import type { Exercise } from "../db/schema";

/**
 * Equipment/movement/compound tags, keyed by nameEn. Applied as a startup backfill
 * (not baked into seed.ts) so it reaches exercises already seeded on existing installs
 * without needing a schema migration or reseed. Each field backfills independently, so
 * adding a new tag here (like isCompound) still reaches rows that were already patched
 * for an earlier field.
 */
interface ExerciseMeta {
  equipment?: string;
  movementPattern?: string;
  /** compound (multi-joint) vs isolation — drives the rest-timer rationale caption */
  isCompound?: boolean;
}

const METADATA: Record<string, ExerciseMeta> = {
  "Overhead Press (barbell/DB)": { equipment: "Barbell/Dumbbell", movementPattern: "Vertical push", isCompound: true },
  "Incline / Flat Bench Press": { equipment: "Barbell/Dumbbell", movementPattern: "Horizontal push", isCompound: true },
  "Dumbbell Lateral Raise": { equipment: "Dumbbell", movementPattern: "Shoulder isolation", isCompound: false },
  "Cable Lateral Raise (behind back)": { equipment: "Cable", movementPattern: "Shoulder isolation", isCompound: false },
  "Overhead Triceps Extension": { equipment: "Dumbbell/Cable", movementPattern: "Elbow extension", isCompound: false },
  Dips: { equipment: "Bodyweight/Bars", movementPattern: "Vertical push", isCompound: true },
  "Pull-ups (strict)": { equipment: "Pull-up bar", movementPattern: "Vertical pull", isCompound: true },
  "Barbell / Chest-Supported Row": { equipment: "Barbell/Machine", movementPattern: "Horizontal pull", isCompound: true },
  "Barbell / Dumbbell Shrugs": { equipment: "Barbell/Dumbbell", movementPattern: "Scapular elevation", isCompound: false },
  "Face Pulls": { equipment: "Cable", movementPattern: "Horizontal pull", isCompound: false },
  "Incline Dumbbell Curl": { equipment: "Dumbbell", movementPattern: "Elbow flexion", isCompound: false },
  "Hammer Curl": { equipment: "Dumbbell", movementPattern: "Elbow flexion", isCompound: false },
  "Goblet / Back Squat": { equipment: "Barbell/Dumbbell", movementPattern: "Squat", isCompound: true },
  "Leg Press": { equipment: "Machine", movementPattern: "Squat", isCompound: true },
  "Romanian Deadlift (light-moderate)": { equipment: "Barbell/Dumbbell", movementPattern: "Hip hinge", isCompound: true },
  "Leg Extension": { equipment: "Machine", movementPattern: "Knee extension", isCompound: false },
  "Seated/Lying Leg Curl (→ Nordic eccentrics)": { equipment: "Machine", movementPattern: "Knee flexion", isCompound: false },
  "Split Squat / Bulgarian (start bodyweight)": { equipment: "Bodyweight/Dumbbell", movementPattern: "Lunge", isCompound: true },
  "Standing Calf Raise": { equipment: "Machine/Bodyweight", movementPattern: "Ankle extension", isCompound: false },
  "Cable Curl": { equipment: "Cable", movementPattern: "Elbow flexion", isCompound: false },
  "Rope Pushdown": { equipment: "Cable", movementPattern: "Elbow extension", isCompound: false },
  "Rear-Delt Flye": { equipment: "Dumbbell/Machine", movementPattern: "Shoulder isolation", isCompound: false },
};

export async function backfillExerciseMetadata(): Promise<void> {
  const exercises = await db.exercises.toArray();
  for (const ex of exercises) {
    const meta = METADATA[ex.nameEn];
    if (!meta) continue;
    const patch: Partial<Exercise> = {};
    if (ex.equipment == null && meta.equipment != null) patch.equipment = meta.equipment;
    if (ex.movementPattern == null && meta.movementPattern != null) patch.movementPattern = meta.movementPattern;
    if (ex.isCompound == null && meta.isCompound != null) patch.isCompound = meta.isCompound;
    if (Object.keys(patch).length > 0) await db.exercises.update(ex.id!, patch);
  }
}
