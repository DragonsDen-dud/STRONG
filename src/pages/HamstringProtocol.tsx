import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import type { Exercise } from "../db/schema";
import { HAMSTRING_STAGES, getStageExercises, confirmStagePainFree, advanceHamstringStage } from "../lib/hamstringProtocol";

export default function HamstringProtocol() {
  const state = useLiveQuery(() => db.hamstringProtocol.get("current"), []);
  const [exercisesByStage, setExercisesByStage] = useState<Record<number, Exercise[]>>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const entries = await Promise.all(HAMSTRING_STAGES.map(async (s) => [s.stage, await getStageExercises(s.stage)] as const));
      if (!cancelled) setExercisesByStage(Object.fromEntries(entries));
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!state) return <div className="p-6 text-center text-slate-400">Loading…</div>;

  const canAdvance = Boolean(state.stageConfirmations[state.currentStage]) && !state.flagged;

  return (
    <div className="mx-auto max-w-md px-4 pt-6">
      <Link to="/" className="-m-2 mb-1 inline-block p-2 text-sm text-slate-400">
        ‹ Back
      </Link>
      <h1 className="mb-1 text-xl font-bold">Hamstring Protocol</h1>
      <p className="mb-4 text-sm text-slate-500">Askling / Aspetar staged progression — advance only when pain-free</p>

      {state.flagged && (
        <div className="mb-4 rounded-2xl bg-rose-950/60 px-4 py-3 text-sm text-rose-200 ring-1 ring-rose-800">
          ⚠ {state.flagNote ?? "Pain noted"} — current stage marked not cleared. Re-confirm pain-free below to unlock progression.
        </div>
      )}

      <div className="flex flex-col gap-3">
        {HAMSTRING_STAGES.map((stage) => {
          const status = stage.stage < state.currentStage ? "done" : stage.stage === state.currentStage ? "current" : "locked";
          const exercises = exercisesByStage[stage.stage] ?? [];
          const confirmed = Boolean(state.stageConfirmations[stage.stage]);

          return (
            <div
              key={stage.stage}
              className={`rounded-2xl p-4 ${
                status === "current" ? "bg-slate-900 ring-1 ring-accent" : status === "done" ? "bg-slate-900/60" : "bg-slate-900/30 opacity-60"
              }`}
            >
              <div className="mb-1 flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                    status === "done" ? "bg-emerald-600" : status === "current" ? "bg-accent" : "bg-slate-700"
                  }`}
                >
                  {status === "done" ? "✓" : stage.stage}
                </span>
                <h2 className="font-semibold">{stage.titleEn}</h2>
              </div>
              <p className="mb-1 text-xs text-slate-500">{stage.titleRu}</p>
              <p className="mb-2 text-xs text-slate-400">{stage.descriptionEn}</p>

              {exercises.length > 0 && (
                <ul className="mb-2 flex flex-col gap-0.5">
                  {exercises.map((e) => (
                    <li key={e.id} className="text-xs text-slate-300">
                      • {e.nameEn} <span className="text-slate-500">({e.nameRu})</span>
                    </li>
                  ))}
                </ul>
              )}

              {status === "current" && (
                <div className="mt-3 flex flex-col gap-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="h-5 w-5 accent-emerald-600"
                      checked={confirmed}
                      onChange={(e) => (e.target.checked ? confirmStagePainFree(stage.stage) : db.hamstringProtocol.update("current", { stageConfirmations: { ...state.stageConfirmations, [stage.stage]: false } }))}
                    />
                    This stage was pain-free
                  </label>
                  <button
                    onClick={() => advanceHamstringStage()}
                    disabled={!canAdvance || stage.stage >= HAMSTRING_STAGES.length}
                    className="min-h-[44px] rounded-xl bg-accent text-sm font-semibold text-white disabled:opacity-40"
                  >
                    Advance to next stage
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
