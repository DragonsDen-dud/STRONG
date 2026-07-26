import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { effectivePhase, PHASE_LABELS, advanceWeek, startNewBlock, cyclePhaseOverride } from "../lib/mesocycle";
import { computeWeeklyVolume } from "../lib/volume";
import { getScheduleFlags } from "../lib/scheduleFlags";
import { getBackupReminder } from "../lib/backupReminder";

export default function Dashboard() {
  const meso = useLiveQuery(() => db.mesocycle.get("current"), []);
  const hamstring = useLiveQuery(() => db.hamstringProtocol.get("current"), []);
  const volume = useLiveQuery(() => computeWeeklyVolume(), []);
  const flags = useLiveQuery(() => getScheduleFlags(), []);
  const backupReminder = useLiveQuery(() => getBackupReminder(), []);

  if (!meso) return null;

  const phase = effectivePhase(meso);
  const isOverride = meso.phaseOverride != null;
  const priorityVolume = volume?.filter((v) => v.group.priority) ?? [];

  return (
    <div className="mb-6 flex flex-col gap-2.5">
      <div className="rounded-2xl bg-slate-900 px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold">
              Week {meso.currentWeek} of {meso.totalWeeks}
              <button
                onClick={() => cyclePhaseOverride()}
                className="-my-1 ml-1.5 p-1 text-accent-light"
                aria-label="Cycle manual phase override (ramp / peak / deload / auto)"
              >
                — {PHASE_LABELS[phase]}
                {isOverride ? " (manual)" : ""}
              </button>
            </p>
            <p className="text-[11px] text-slate-500">Block started {meso.blockStartDate}</p>
          </div>
          <div className="flex gap-1.5">
            <button
              onClick={() => advanceWeek()}
              className="min-h-[44px] rounded-full bg-slate-800 px-3 text-xs font-medium active:bg-slate-700"
              aria-label="Advance one week"
            >
              +1 week
            </button>
            <button
              onClick={() => {
                if (confirm("Start a new block? This resets to Week 1.")) startNewBlock();
              }}
              className="min-h-[44px] rounded-full bg-slate-800 px-3 text-xs font-medium active:bg-slate-700"
              aria-label="Start a new mesocycle block, resetting to Week 1"
            >
              New block
            </button>
          </div>
        </div>
      </div>

      {phase === "deload" && (
        <div className="rounded-2xl bg-amber-950/60 px-4 py-3 text-sm text-amber-200 ring-1 ring-amber-800">
          ⚠ Deload week — target ~50% of your usual sets.
        </div>
      )}

      {flags?.map((flag) => (
        <div key={flag.id} className="rounded-2xl bg-amber-950/60 px-4 py-3 text-sm text-amber-200 ring-1 ring-amber-800">
          ⚠ {flag.message}
        </div>
      ))}

      {hamstring?.flagged && (
        <Link
          to="/hamstring-protocol"
          className="rounded-2xl bg-rose-950/60 px-4 py-3 text-sm text-rose-200 ring-1 ring-rose-800"
        >
          ⚠ Hamstring stage not cleared — {hamstring.flagNote ?? "pain noted"}. Tap to review.
        </Link>
      )}

      {backupReminder && (
        <Link to="/export" className="rounded-2xl bg-amber-950/60 px-4 py-3 text-sm text-amber-200 ring-1 ring-amber-800">
          💾 {backupReminder} Tap to back up now.
        </Link>
      )}

      {volume && (
        <Link to="/volume" className="rounded-2xl bg-slate-900 px-4 py-3 active:bg-slate-800">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Volume this week</p>
          <div className="flex flex-col gap-1.5">
            {priorityVolume.map((v) => (
              <VolumeBar key={v.group.key} sets={v.sets} min={v.group.min} max={v.group.max} label={v.group.label} status={v.status} />
            ))}
          </div>
          <p className="mt-2 text-[11px] text-accent-light">View full breakdown ›</p>
        </Link>
      )}
    </div>
  );
}

function VolumeBar({ label, sets, min, max, status }: { label: string; sets: number; min: number; max: number; status: string }) {
  const pct = Math.min(100, (sets / max) * 100);
  const color = status === "below" ? "bg-amber-500" : status === "above" ? "bg-rose-500" : "bg-emerald-500";
  return (
    <div>
      <div className="mb-0.5 flex justify-between text-[11px] text-slate-400">
        <span>{label}</span>
        <span>
          {sets}/{min}-{max} sets
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
