import { db } from "../db";

export interface VolumeGroupConfig {
  key: string;
  label: string;
  labelRu: string;
  muscleGroups: string[];
  min: number;
  max: number;
  priority: boolean;
}

// Target ranges per the training brochure: priority muscles (shoulders/traps/biceps)
// sit at the top of the range (16-22 sets/week); everything else is 10-14.
export const VOLUME_GROUPS: VolumeGroupConfig[] = [
  { key: "shoulders", label: "Shoulders", labelRu: "Плечи", muscleGroups: ["shoulders", "rear-delts"], min: 16, max: 22, priority: true },
  { key: "traps", label: "Traps", labelRu: "Трапеции", muscleGroups: ["traps"], min: 16, max: 22, priority: true },
  { key: "biceps", label: "Biceps", labelRu: "Бицепс", muscleGroups: ["biceps"], min: 16, max: 22, priority: true },
  { key: "chest", label: "Chest", labelRu: "Грудь", muscleGroups: ["chest"], min: 10, max: 14, priority: false },
  { key: "back", label: "Back", labelRu: "Спина", muscleGroups: ["back"], min: 10, max: 14, priority: false },
  { key: "triceps", label: "Triceps", labelRu: "Трицепс", muscleGroups: ["triceps"], min: 10, max: 14, priority: false },
  { key: "legs", label: "Legs", labelRu: "Ноги", muscleGroups: ["legs", "hamstrings", "calves"], min: 10, max: 14, priority: false },
];

export type VolumeStatus = "below" | "in-range" | "above";

export interface VolumeResult {
  group: VolumeGroupConfig;
  sets: number;
  status: VolumeStatus;
}

function statusFor(sets: number, min: number, max: number): VolumeStatus {
  if (sets < min) return "below";
  if (sets > max) return "above";
  return "in-range";
}

/** Shared by computeWeeklyVolume (rolling window from today) and computeVolumeForRange (an arbitrary week). */
async function tallyVolumeForRange(sinceIso: string, untilIso: string): Promise<VolumeResult[]> {
  const [sets, exercises] = await Promise.all([
    db.sets
      .where("date")
      .between(sinceIso, untilIso, true, true)
      .and((s) => s.completed)
      .toArray(),
    db.exercises.toArray(),
  ]);

  const exerciseById = new Map(exercises.map((e) => [e.id!, e]));
  const countByMuscleGroup = new Map<string, number>();

  for (const s of sets) {
    const ex = exerciseById.get(s.exerciseId);
    if (!ex || ex.category !== "strength") continue;
    if (ex.loggableType && ex.loggableType !== "sets") continue; // duration/completion entries aren't resistance-training "hard sets"
    countByMuscleGroup.set(ex.muscleGroup, (countByMuscleGroup.get(ex.muscleGroup) ?? 0) + 1);
  }

  return VOLUME_GROUPS.map((group) => {
    const sets = group.muscleGroups.reduce((sum, mg) => sum + (countByMuscleGroup.get(mg) ?? 0), 0);
    return { group, sets, status: statusFor(sets, group.min, group.max) };
  });
}

/** Tallies completed strength working sets per muscle group over the last `days` days (default 7), rolling from today. */
export async function computeWeeklyVolume(days = 7): Promise<VolumeResult[]> {
  const since = new Date();
  since.setDate(since.getDate() - (days - 1));
  const sinceIso = since.toISOString().slice(0, 10);
  const todayIso = new Date().toISOString().slice(0, 10);
  return tallyVolumeForRange(sinceIso, todayIso);
}

/** Same tally, but for a specific Monday-Sunday week (or any explicit date range) rather than a rolling window from today — used for past-week analysis in History. */
export async function computeVolumeForRange(sinceIso: string, untilIso: string): Promise<VolumeResult[]> {
  return tallyVolumeForRange(sinceIso, untilIso);
}
