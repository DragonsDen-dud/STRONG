import { db, ensureMesocycle } from "../db";
import type { Mesocycle, MesocyclePhase } from "../db/schema";

export function derivePhase(week: number, totalWeeks: number): MesocyclePhase {
  if (week >= totalWeeks) return "deload";
  if (week === totalWeeks - 1) return "peak";
  return "ramp";
}

export function effectivePhase(meso: Mesocycle): MesocyclePhase {
  return meso.phaseOverride ?? derivePhase(meso.currentWeek, meso.totalWeeks);
}

export const PHASE_LABELS: Record<MesocyclePhase, string> = {
  ramp: "ramping volume",
  peak: "peak volume (MRV)",
  deload: "deload",
};

export async function advanceWeek(): Promise<void> {
  const meso = await ensureMesocycle();
  if (meso.currentWeek >= meso.totalWeeks) {
    await startNewBlock();
    return;
  }
  await db.mesocycle.update("current", { currentWeek: meso.currentWeek + 1 });
}

export async function startNewBlock(): Promise<void> {
  await db.mesocycle.update("current", {
    currentWeek: 1,
    blockStartDate: new Date().toISOString().slice(0, 10),
    phaseOverride: null,
  });
}

const PHASE_CYCLE: (MesocyclePhase | null)[] = [null, "ramp", "peak", "deload"];

export async function cyclePhaseOverride(): Promise<void> {
  const meso = await ensureMesocycle();
  const idx = PHASE_CYCLE.indexOf(meso.phaseOverride ?? null);
  const next = PHASE_CYCLE[(idx + 1) % PHASE_CYCLE.length];
  await db.mesocycle.update("current", { phaseOverride: next });
}
