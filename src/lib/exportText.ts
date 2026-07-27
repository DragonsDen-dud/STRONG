import { db, ensureMesocycle } from "../db";
import { effectivePhase, PHASE_LABELS } from "./mesocycle";
import { computeWeeklyVolume } from "./volume";
import { effectiveDurationMin } from "./sessionDuration";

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

  const painSets = await db.sets
    .where("date")
    .aboveOrEqual(sinceIso)
    .and((s) => Boolean(s.painFlag))
    .toArray();
  if (painSets.length > 0) {
    const painLines = painSets
      .sort((a, b) => (a.date < b.date ? -1 : 1))
      .map((s) => `${exerciseById.get(s.exerciseId)?.nameEn ?? "Unknown"} (${s.date})`);
    lines.push(`⚠ Pain noted: ${painLines.join("; ")}`);
    lines.push("");
  }

  const meso = await ensureMesocycle();
  lines.push(`Mesocycle: Week ${meso.currentWeek} of ${meso.totalWeeks} — ${PHASE_LABELS[effectivePhase(meso)]}`);

  const volume = await computeWeeklyVolume();
  lines.push(
    "Volume (last 7d): " +
      volume.map((v) => `${v.group.label} ${v.sets}/${v.group.min}-${v.group.max} (${v.status})`).join(", ")
  );
  lines.push("");

  lines.push(`Training log — last ${days} days (${sessions.length} sessions)`);
  lines.push("");

  for (const session of sessions) {
    const sets = await db.sets
      .where("sessionId")
      .equals(session.id!)
      .and((s) => s.completed)
      .toArray();
    if (sets.length === 0) continue;

    const durationMin = effectiveDurationMin(session);
    lines.push(`## ${session.date} — ${session.routineLabel}${durationMin != null ? ` (${durationMin} min)` : ""}`);

    const byExercise = new Map<number, typeof sets>();
    for (const s of sets) {
      const arr = byExercise.get(s.exerciseId) ?? [];
      arr.push(s);
      byExercise.set(s.exerciseId, arr);
    }

    for (const [exerciseId, exSets] of byExercise) {
      const ex = exerciseById.get(exerciseId);
      const name = ex?.nameEn ?? "Unknown";
      const loggableType = ex?.loggableType ?? "sets";
      exSets.sort((a, b) => a.setIndex - b.setIndex);

      if (loggableType === "completion") {
        lines.push(`${name}: completed${exSets.length > 1 ? ` ×${exSets.length}` : ""}`);
      } else if (loggableType === "duration") {
        const parts = exSets.map((s) => `${s.primary ?? "?"}s`);
        lines.push(`${name}: ${parts.join(", ")}`);
      } else if (ex?.category === "strength") {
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
