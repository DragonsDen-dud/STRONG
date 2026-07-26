import { db } from "../db";

/** Compact, token-light, human-readable summary of the last N days for pasting into Claude. */
export async function buildClaudeExportText(days = 14): Promise<string> {
  const since = new Date();
  since.setDate(since.getDate() - days);
  const sinceIso = since.toISOString().slice(0, 10);

  const sessions = await db.sessions.where("date").aboveOrEqual(sinceIso).sortBy("date");
  if (sessions.length === 0) return "No sessions logged in the last " + days + " days.";

  const exercises = await db.exercises.toArray();
  const exerciseById = new Map(exercises.map((e) => [e.id!, e]));

  const lines: string[] = [];
  lines.push(`Training log — last ${days} days (${sessions.length} sessions)`);
  lines.push("");

  for (const session of sessions) {
    const sets = await db.sets
      .where("sessionId")
      .equals(session.id!)
      .and((s) => s.completed)
      .toArray();
    if (sets.length === 0) continue;

    lines.push(`## ${session.date} — ${session.routineLabel}`);

    const byExercise = new Map<number, typeof sets>();
    for (const s of sets) {
      const arr = byExercise.get(s.exerciseId) ?? [];
      arr.push(s);
      byExercise.set(s.exerciseId, arr);
    }

    for (const [exerciseId, exSets] of byExercise) {
      const ex = exerciseById.get(exerciseId);
      const name = ex?.nameEn ?? "Unknown";
      exSets.sort((a, b) => a.setIndex - b.setIndex);

      if (ex?.category === "strength") {
        const parts = exSets.map((s) => `${s.secondary ?? "?"}@${s.primary ?? "?"}kg${s.tertiary != null ? `(RIR${s.tertiary})` : ""}`);
        lines.push(`${name}: ${parts.join(", ")}`);
      } else {
        const parts = exSets.map((s) => {
          const bits = [];
          if (s.primary != null) bits.push(`${s.primary}km`);
          if (s.secondary != null) bits.push(`${s.secondary}min`);
          if (s.tertiary != null) bits.push(`(${s.tertiary})`);
          return bits.join(" ");
        });
        lines.push(`${name}: ${parts.join(", ")}`);
      }
    }
    lines.push("");
  }

  const bodyLog = await db.bodyLog.where("date").aboveOrEqual(sinceIso).sortBy("date");
  const withWeight = bodyLog.filter((b) => b.weightKg != null);
  if (withWeight.length > 0) {
    lines.push("## Bodyweight");
    lines.push(withWeight.map((b) => `${b.date}: ${b.weightKg}kg`).join(", "));
  }

  return lines.join("\n").trim();
}

export async function copyToClipboard(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}
