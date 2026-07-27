import { db } from "../db";
import type { Routine } from "../db/schema";

/**
 * Saves a freshly built custom workout as a first-class, reusable template — a normal
 * Routine row with no variants, so it shows up on Home as its own bubble going forward.
 */
export async function saveCustomTemplate(nameEn: string, nameRu: string, exerciseIds: number[]): Promise<Routine> {
  const routine: Routine = {
    key: `custom-${Date.now()}`,
    nameEn,
    nameRu,
    emoji: "⭐",
    color: "bg-violet-600",
    exerciseIds,
  };
  const id = await db.routines.add(routine);
  return { ...routine, id };
}
