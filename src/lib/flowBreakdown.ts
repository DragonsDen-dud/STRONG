import { db } from "../db";
import type { Exercise } from "../db/schema";

/**
 * Tier O: breaks the composite "Morning Yoga / Mobility Flow" down into its individual
 * poses as separate, independently selectable completion-based entries, while leaving the
 * original flow exercise untouched so it's still browsable/startable as one convenience
 * default. Each sub-movement is tagged belongsToFlow so its identity as part of the flow
 * isn't lost. Scoped to Mobility/yoga content per the spec — gym/pull-up exercises stay atomic.
 */

const FLOW_NAME = "Morning Yoga / Mobility Flow";
const FLOW_ROUTINE_KEY = "mobility";
const FLOW_VARIANT_KEYS = ["mobility-morning", "mobility-cooldown"];

let exerciseIdByNameCache: Map<string, number> | null = null;

async function exerciseIdByName(): Promise<Map<string, number>> {
  if (exerciseIdByNameCache) return exerciseIdByNameCache;
  const all = await db.exercises.toArray();
  exerciseIdByNameCache = new Map(all.filter((e) => e.id != null).map((e) => [e.nameEn, e.id!]));
  return exerciseIdByNameCache;
}

// Poses already present in the library (Tier H gallery items, or a stretch tier entry) —
// tagged in place with belongsToFlow rather than duplicated.
const EXISTING_POSES = ["Cat-Cow", "World's Greatest Stretch", "Child's Pose / Lat Stretch"];

interface NewPoseDef {
  nameEn: string;
  nameRu: string;
}

// Genuinely new sub-movements from the flow's own notes, not yet represented as standalone entries.
const NEW_POSES: NewPoseDef[] = [
  { nameEn: "Downward Dog", nameRu: "Собака мордой вниз" },
  { nameEn: "Low Lunge", nameRu: "Низкий выпад" },
  { nameEn: "Sun Salutation A", nameRu: "Приветствие солнцу A" },
  { nameEn: "Gentle Twists", nameRu: "Мягкие скручивания" },
  { nameEn: "Seated Forward Fold (gentle)", nameRu: "Наклон вперёд сидя (мягкий)" },
];

export async function breakDownCompositeFlows(): Promise<void> {
  const byName = await exerciseIdByName();
  const flowId = byName.get(FLOW_NAME);
  if (flowId == null) return; // nothing to break down if the parent flow doesn't exist

  const routine = await db.routines.where("key").equals(FLOW_ROUTINE_KEY).first();

  function attachToMobility(exerciseId: number, updatedIds: Map<string, number[]>) {
    if (!routine) return;
    const baseIds = updatedIds.get("__base__") ?? routine.exerciseIds;
    if (!baseIds.includes(exerciseId)) updatedIds.set("__base__", [...baseIds, exerciseId]);
    for (const vk of FLOW_VARIANT_KEYS) {
      const current = updatedIds.get(vk) ?? routine.variants?.find((v) => v.key === vk)?.exerciseIds ?? [];
      if (!current.includes(exerciseId)) updatedIds.set(vk, [...current, exerciseId]);
    }
  }

  const pendingIds = new Map<string, number[]>();

  // 1) Tag existing poses in place.
  for (const nameEn of EXISTING_POSES) {
    const id = byName.get(nameEn);
    if (id == null) continue;
    const existing = await db.exercises.get(id);
    if (!existing || existing.belongsToFlow != null) continue;
    await db.exercises.update(id, { belongsToFlow: FLOW_NAME });
    attachToMobility(id, pendingIds);
  }

  // 2) Insert genuinely new sub-movement poses.
  for (const def of NEW_POSES) {
    if (byName.has(def.nameEn)) continue;
    const newExercise: Omit<Exercise, "id"> = {
      nameEn: def.nameEn,
      nameRu: def.nameRu,
      category: "mobility",
      muscleGroup: "mobility",
      defaultRestSec: 0,
      fieldLabels: ["-", "-", "-"],
      loggableType: "completion",
      belongsToFlow: FLOW_NAME,
    };
    const newId = await db.exercises.add(newExercise);
    byName.set(def.nameEn, newId);
    attachToMobility(newId, pendingIds);
  }

  // 3) Apply the accumulated routine/variant membership updates once.
  if (routine && pendingIds.size > 0) {
    const updatedExerciseIds = pendingIds.get("__base__") ?? routine.exerciseIds;
    const updatedVariants = routine.variants?.map((v) =>
      pendingIds.has(v.key) ? { ...v, exerciseIds: pendingIds.get(v.key)! } : v
    );
    await db.routines.update(routine.id!, { exerciseIds: updatedExerciseIds, variants: updatedVariants });
  }
}
