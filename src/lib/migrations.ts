import { db } from "../db";

// nameEn isn't an indexed field, so all name-based lookups here go through a single
// toArray() + JS Map rather than per-name Dexie .where() queries (which would throw
// a SchemaError).
let exerciseIdByNameCache: Map<string, number> | null = null;

async function exerciseIdByName(): Promise<Map<string, number>> {
  if (exerciseIdByNameCache) return exerciseIdByNameCache;
  const all = await db.exercises.toArray();
  exerciseIdByNameCache = new Map(all.filter((e) => e.id != null).map((e) => [e.nameEn, e.id!]));
  return exerciseIdByNameCache;
}

async function idsByNames(names: string[]): Promise<number[]> {
  const map = await exerciseIdByName();
  const ids: number[] = [];
  for (const name of names) {
    const id = map.get(name);
    if (id != null) ids.push(id);
  }
  return ids;
}

interface VariantDef {
  key: string;
  nameEn: string;
  nameRu: string;
  names: string[];
}

const FOCUS_VARIANT_DEFS: Record<string, VariantDef[]> = {
  push: [
    {
      key: "push-shoulders",
      nameEn: "Shoulders priority",
      nameRu: "Плечи в приоритете",
      names: ["Overhead Press (barbell/DB)", "Dumbbell Lateral Raise", "Cable Lateral Raise (behind back)"],
    },
    { key: "push-chest", nameEn: "Chest priority", nameRu: "Грудь в приоритете", names: ["Incline / Flat Bench Press", "Dips"] },
    {
      key: "push-triceps",
      nameEn: "Triceps & general push volume",
      nameRu: "Трицепс и объём",
      names: ["Overhead Triceps Extension", "Dips", "Incline / Flat Bench Press"],
    },
  ],
  pull: [
    { key: "pull-back", nameEn: "Back priority", nameRu: "Спина в приоритете", names: ["Pull-ups (strict)", "Barbell / Chest-Supported Row"] },
    {
      key: "pull-biceps",
      nameEn: "Biceps & volume",
      nameRu: "Бицепс и объём",
      names: ["Incline Dumbbell Curl", "Hammer Curl", "Barbell / Chest-Supported Row"],
    },
    { key: "pull-traps", nameEn: "Traps & posture", nameRu: "Трапеции и осанка", names: ["Barbell / Dumbbell Shrugs", "Face Pulls"] },
  ],
  legs: [
    {
      key: "legs-quads",
      nameEn: "Quads/squat priority",
      nameRu: "Квадрицепс/присед",
      names: ["Goblet / Back Squat", "Leg Extension", "Split Squat / Bulgarian (start bodyweight)"],
    },
    {
      key: "legs-posterior",
      nameEn: "Posterior chain/glutes (hamstring-aware)",
      nameRu: "Задняя поверхность/ягодицы",
      names: ["Romanian Deadlift (light-moderate)", "Seated/Lying Leg Curl (→ Nordic eccentrics)"],
    },
    {
      key: "legs-volume",
      nameEn: "General leg volume/endurance",
      nameRu: "Общий объём/выносливость",
      names: ["Leg Press", "Split Squat / Bulgarian (start bodyweight)", "Standing Calf Raise"],
    },
  ],
  "friday-pump": [
    { key: "friday-forearms", nameEn: "Forearms & grip", nameRu: "Предплечья и хват", names: [] },
    { key: "friday-abs", nameEn: "Abs & core", nameRu: "Пресс и кор", names: [] },
    { key: "friday-calves", nameEn: "Calves & stabilizers", nameRu: "Икры и стабилизаторы", names: ["Standing Calf Raise"] },
    { key: "friday-neck", nameEn: "Neck & posture", nameRu: "Шея и осанка", names: ["Face Pulls"] },
  ],
  mobility: [
    { key: "mobility-morning", nameEn: "General morning flow", nameRu: "Утренняя общая", names: ["Morning Yoga / Mobility Flow"] },
    {
      key: "mobility-shoulders",
      nameEn: "Shoulders & upper back mobility",
      nameRu: "Плечи и грудной отдел",
      names: ["Band Pull-Aparts", "Banded External Rotation", "Band/Wall Shoulder Dislocates", "Scapular Pull-ups", "Scapular Push-ups"],
    },
    {
      key: "mobility-hips",
      nameEn: "Hips & lower back mobility",
      nameRu: "Бёдра и поясница",
      names: ["Leg Swings", "Bodyweight Glute Bridge", "Hamstring 'Extender' Isometric (Askling)", "Bodyweight Squats + Walking Lunges"],
    },
    { key: "mobility-cooldown", nameEn: "Post-workout stretch", nameRu: "Растяжка после тренировки", names: ["Morning Yoga / Mobility Flow"] },
  ],
};

/** Backfills the Tier-B multi-select focus variants onto routines seeded before this tier shipped. */
export async function migrateFocusVariants(): Promise<void> {
  for (const [routineKey, defs] of Object.entries(FOCUS_VARIANT_DEFS)) {
    const routine = await db.routines.where("key").equals(routineKey).first();
    if (!routine) continue;
    if (routine.multiSelect && routine.variants && routine.variants.length > 0) continue;

    const variants = [];
    const allIds = new Set<number>();
    for (const def of defs) {
      const exerciseIds = await idsByNames(def.names);
      exerciseIds.forEach((id) => allIds.add(id));
      variants.push({ key: def.key, nameEn: def.nameEn, nameRu: def.nameRu, exerciseIds });
    }
    await db.routines.update(routine.id!, {
      variants,
      multiSelect: true,
      exerciseIds: allIds.size > 0 ? Array.from(allIds) : routine.exerciseIds,
    });
  }
}

/** Splits the old single "football" routine into Pickup/Match, seeded separately from this tier on. */
export async function migrateFootballSplit(): Promise<void> {
  const old = await db.routines.where("key").equals("football").first();
  if (!old) return;

  const footballExerciseId = (await exerciseIdByName()).get("11-a-side Football");
  const exerciseIds = footballExerciseId != null ? [footballExerciseId] : old.exerciseIds;

  await db.transaction("rw", db.routines, async () => {
    const pickupExists = await db.routines.where("key").equals("football-pickup").first();
    if (!pickupExists) {
      await db.routines.add({
        key: "football-pickup",
        nameEn: "Football — Pickup",
        nameRu: "Футбол — пикап",
        emoji: "⚽",
        color: old.color,
        exerciseIds,
      });
    }
    const matchExists = await db.routines.where("key").equals("football-match").first();
    if (!matchExists) {
      await db.routines.add({
        key: "football-match",
        nameEn: "Football — Match",
        nameRu: "Футбол — матч",
        emoji: "⚽",
        color: "bg-green-700",
        exerciseIds,
      });
    }
    await db.routines.delete(old.id!);
  });
}
