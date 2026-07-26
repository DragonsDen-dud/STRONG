import { db } from "../db";

/**
 * Equipment/movement tags for the swap picker, keyed by nameEn. Applied as a startup
 * backfill (not baked into seed.ts) so it reaches exercises already seeded on existing
 * installs without needing a schema migration or reseed.
 */
const METADATA: Record<string, { equipment: string; movementPattern: string }> = {
  "Overhead Press (barbell/DB)": { equipment: "Barbell/Dumbbell", movementPattern: "Vertical push" },
  "Incline / Flat Bench Press": { equipment: "Barbell/Dumbbell", movementPattern: "Horizontal push" },
  "Dumbbell Lateral Raise": { equipment: "Dumbbell", movementPattern: "Shoulder isolation" },
  "Cable Lateral Raise (behind back)": { equipment: "Cable", movementPattern: "Shoulder isolation" },
  "Overhead Triceps Extension": { equipment: "Dumbbell/Cable", movementPattern: "Elbow extension" },
  Dips: { equipment: "Bodyweight/Bars", movementPattern: "Vertical push" },
  "Pull-ups (strict)": { equipment: "Pull-up bar", movementPattern: "Vertical pull" },
  "Barbell / Chest-Supported Row": { equipment: "Barbell/Machine", movementPattern: "Horizontal pull" },
  "Barbell / Dumbbell Shrugs": { equipment: "Barbell/Dumbbell", movementPattern: "Scapular elevation" },
  "Face Pulls": { equipment: "Cable", movementPattern: "Horizontal pull" },
  "Incline Dumbbell Curl": { equipment: "Dumbbell", movementPattern: "Elbow flexion" },
  "Hammer Curl": { equipment: "Dumbbell", movementPattern: "Elbow flexion" },
  "Goblet / Back Squat": { equipment: "Barbell/Dumbbell", movementPattern: "Squat" },
  "Leg Press": { equipment: "Machine", movementPattern: "Squat" },
  "Romanian Deadlift (light-moderate)": { equipment: "Barbell/Dumbbell", movementPattern: "Hip hinge" },
  "Leg Extension": { equipment: "Machine", movementPattern: "Knee extension" },
  "Seated/Lying Leg Curl (→ Nordic eccentrics)": { equipment: "Machine", movementPattern: "Knee flexion" },
  "Split Squat / Bulgarian (start bodyweight)": { equipment: "Bodyweight/Dumbbell", movementPattern: "Lunge" },
  "Standing Calf Raise": { equipment: "Machine/Bodyweight", movementPattern: "Ankle extension" },
  "Cable Curl": { equipment: "Cable", movementPattern: "Elbow flexion" },
  "Rope Pushdown": { equipment: "Cable", movementPattern: "Elbow extension" },
  "Rear-Delt Flye": { equipment: "Dumbbell/Machine", movementPattern: "Shoulder isolation" },
};

export async function backfillExerciseMetadata(): Promise<void> {
  const exercises = await db.exercises.toArray();
  for (const ex of exercises) {
    if (ex.equipment != null) continue;
    const meta = METADATA[ex.nameEn];
    if (!meta) continue;
    await db.exercises.update(ex.id!, meta);
  }
}
