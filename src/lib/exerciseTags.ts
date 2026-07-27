import type { Routine } from "../db/schema";

/** Every "routine" or "routine — variant" label an exercise belongs to, for the Master Gallery's comprehensive reference view. */
export function tagsForExercise(routines: Routine[], exerciseId: number): string[] {
  const tags: string[] = [];
  for (const r of routines) {
    if (r.variants && r.variants.length > 0) {
      const matchingVariants = r.variants.filter((v) => v.exerciseIds.includes(exerciseId));
      for (const v of matchingVariants) {
        tags.push(`${r.nameEn} — ${v.nameEn}`);
      }
      if (matchingVariants.length === 0 && r.exerciseIds.includes(exerciseId)) {
        tags.push(r.nameEn);
      }
    } else if (r.exerciseIds.includes(exerciseId)) {
      tags.push(r.nameEn);
    }
  }
  return tags;
}
