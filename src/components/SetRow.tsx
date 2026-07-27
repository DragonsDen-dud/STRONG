import { useState } from "react";
import type { Exercise, SetEntry } from "../db/schema";
import Stepper from "./Stepper";

interface StepConfig {
  step: number;
  min: number;
  max: number;
  precision: number;
}

function stepsFor(exercise: Pick<Exercise, "category" | "loggableType">): [StepConfig, StepConfig, StepConfig] {
  if (exercise.loggableType === "duration") {
    return [
      { step: 5, min: 1, max: 3600, precision: 0 }, // duration (sec)
      { step: 1, min: 0, max: 100, precision: 0 }, // spare
      { step: 1, min: 0, max: 10, precision: 0 }, // feel (1-10)
    ];
  }
  if (exercise.category === "cardio") {
    return [
      { step: 0.1, min: 0.1, max: 200, precision: 1 }, // distance (km)
      { step: 1, min: 1, max: 600, precision: 0 }, // duration (min)
      { step: 1, min: 0, max: 220, precision: 0 }, // avg HR / effort
    ];
  }
  if (exercise.category === "mobility") {
    return [
      { step: 1, min: 1, max: 500, precision: 0 },
      { step: 1, min: 1, max: 200, precision: 0 }, // reps / rounds
      { step: 1, min: 0, max: 10, precision: 0 }, // feel (1-10)
    ];
  }
  return [
    { step: 1.25, min: 1.25, max: 500, precision: 2 }, // weight (kg)
    { step: 1, min: 1, max: 100, precision: 0 }, // reps
    { step: 1, min: 0, max: 10, precision: 0 }, // RIR
  ];
}

interface Props {
  exercise: Exercise;
  set: SetEntry;
  previous?: SetEntry;
  onUpdate: (patch: Partial<SetEntry>) => void;
  onComplete: () => void;
  onDelete: () => void;
  /** shown only for hamstring-protocol exercises; ties into the rehab stage gating */
  showPainToggle?: boolean;
  onTogglePain?: (flagged: boolean) => void;
}

function TargetRepsEditor({ value, onChange }: { value: number | null; onChange: (v: number) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  if (editing) {
    return (
      <input
        type="number"
        inputMode="numeric"
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={() => {
          const n = parseInt(draft, 10);
          if (Number.isFinite(n) && n > 0) onChange(n);
          setEditing(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        aria-label="Target reps"
        className="h-7 w-14 rounded bg-slate-800 px-1.5 text-xs text-white"
      />
    );
  }
  return (
    <button
      onClick={() => {
        setDraft(value != null ? String(value) : "");
        setEditing(true);
      }}
      className="-m-2 p-2 text-xs text-slate-400 underline decoration-dotted"
      aria-label={`Edit target reps, currently ${value ?? "not set"}`}
    >
      🎯 Target: {value ?? "—"}
    </button>
  );
}

export default function SetRow({ exercise, set, previous, onUpdate, onComplete, onDelete, showPainToggle, onTogglePain }: Props) {
  const [labelA, labelB, labelC] = exercise.fieldLabels;
  const [stepA, stepB, stepC] = stepsFor(exercise);
  const showA = labelA !== "-";
  const showB = labelB !== "-";
  const showC = labelC !== "-";
  const showTarget = exercise.category === "strength" && (exercise.loggableType ?? "sets") === "sets";
  const completionPct = showTarget && set.completed && set.targetReps ? Math.round(((set.secondary ?? 0) / set.targetReps) * 100) : null;

  function applyPrevious() {
    if (!previous) return;
    onUpdate({ primary: previous.primary, secondary: previous.secondary, tertiary: previous.tertiary });
  }

  return (
    <div className={`rounded-2xl border p-3 ${set.completed ? "border-emerald-700 bg-emerald-950/40" : "border-slate-800 bg-slate-900"}`}>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Set {set.setIndex}</span>
        <div className="flex items-center gap-4">
          {showTarget && <TargetRepsEditor value={set.targetReps ?? null} onChange={(v) => onUpdate({ targetReps: v })} />}
          {previous && (
            <button onClick={applyPrevious} className="-m-2 p-2 text-xs text-accent-light underline decoration-dotted">
              Prev: {previous.primary ?? "-"}
              {showA && showB ? " × " : ""}
              {previous.secondary ?? "-"}
            </button>
          )}
          {showPainToggle && (
            <button
              onClick={() => onTogglePain?.(!set.painFlag)}
              className={`-m-2 p-2 text-xs ${set.painFlag ? "text-rose-400" : "text-slate-500"}`}
              aria-label={`${set.painFlag ? "Clear" : "Flag"} pain or cramp on set ${set.setIndex}`}
              aria-pressed={Boolean(set.painFlag)}
            >
              ⚠ {set.painFlag ? "Pain noted" : "Pain?"}
            </button>
          )}
          <button onClick={onDelete} className="-m-2 p-2 text-xs text-slate-500" aria-label={`Delete set ${set.setIndex}`}>
            ✕
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        {showA && (
          <div>
            <div className="mb-1 text-[10px] text-slate-500">{labelA}</div>
            <Stepper
              value={set.primary}
              step={stepA.step}
              min={stepA.min}
              max={stepA.max}
              precision={stepA.precision}
              label={labelA}
              onChange={(v) => onUpdate({ primary: v })}
            />
          </div>
        )}
        {showB && (
          <div>
            <div className="mb-1 text-[10px] text-slate-500">{labelB}</div>
            <Stepper
              value={set.secondary}
              step={stepB.step}
              min={stepB.min}
              max={stepB.max}
              precision={stepB.precision}
              label={labelB}
              onChange={(v) => onUpdate({ secondary: v })}
            />
          </div>
        )}
        {showC && (
          <div>
            <div className="mb-1 text-[10px] text-slate-500">{labelC}</div>
            <Stepper
              value={set.tertiary}
              step={stepC.step}
              min={stepC.min}
              max={stepC.max}
              precision={stepC.precision}
              label={labelC}
              onChange={(v) => onUpdate({ tertiary: v })}
            />
          </div>
        )}

        <button
          onClick={onComplete}
          className={`ml-auto flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-2xl font-bold transition-colors ${
            set.completed ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-500 active:bg-emerald-700 active:text-white"
          }`}
          aria-label={set.completed ? `Mark set ${set.setIndex} incomplete` : `Complete set ${set.setIndex}`}
        >
          ✓
        </button>
      </div>
      {completionPct != null && (
        <p className="mt-1.5 text-right text-xs text-slate-500">Target completion: {completionPct}%</p>
      )}
    </div>
  );
}
