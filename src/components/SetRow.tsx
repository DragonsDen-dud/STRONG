import type { Exercise, SetEntry } from "../db/schema";
import Stepper from "./Stepper";

interface StepConfig {
  step: number;
  precision: number;
}

function stepsFor(category: Exercise["category"]): [StepConfig, StepConfig, StepConfig] {
  if (category === "cardio") {
    return [
      { step: 0.1, precision: 1 },
      { step: 1, precision: 0 },
      { step: 1, precision: 0 },
    ];
  }
  if (category === "mobility") {
    return [
      { step: 1, precision: 0 },
      { step: 1, precision: 0 },
      { step: 1, precision: 0 },
    ];
  }
  return [
    { step: 1.25, precision: 2 },
    { step: 1, precision: 0 },
    { step: 1, precision: 0 },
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

export default function SetRow({ exercise, set, previous, onUpdate, onComplete, onDelete, showPainToggle, onTogglePain }: Props) {
  const [labelA, labelB, labelC] = exercise.fieldLabels;
  const [stepA, stepB, stepC] = stepsFor(exercise.category);
  const showA = labelA !== "-";
  const showB = labelB !== "-";
  const showC = labelC !== "-";

  function applyPrevious() {
    if (!previous) return;
    onUpdate({ primary: previous.primary, secondary: previous.secondary, tertiary: previous.tertiary });
  }

  return (
    <div className={`rounded-2xl border p-3 ${set.completed ? "border-emerald-700 bg-emerald-950/40" : "border-slate-800 bg-slate-900"}`}>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Set {set.setIndex}</span>
        <div className="flex items-center gap-3">
          {previous && (
            <button onClick={applyPrevious} className="text-xs text-accent-light underline decoration-dotted">
              Prev: {previous.primary ?? "-"}
              {showA && showB ? " × " : ""}
              {previous.secondary ?? "-"}
            </button>
          )}
          {showPainToggle && (
            <button
              onClick={() => onTogglePain?.(!set.painFlag)}
              className={`text-xs ${set.painFlag ? "text-rose-400" : "text-slate-500"}`}
              aria-label="flag pain or cramp on this set"
              aria-pressed={Boolean(set.painFlag)}
            >
              ⚠ {set.painFlag ? "Pain noted" : "Pain?"}
            </button>
          )}
          <button onClick={onDelete} className="text-xs text-slate-500" aria-label="delete set">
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
              precision={stepA.precision}
              disabled={set.completed}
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
              precision={stepB.precision}
              disabled={set.completed}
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
              precision={stepC.precision}
              disabled={set.completed}
              onChange={(v) => onUpdate({ tertiary: v })}
            />
          </div>
        )}

        <button
          onClick={onComplete}
          className={`ml-auto flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-2xl font-bold transition-colors ${
            set.completed ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-500 active:bg-emerald-700 active:text-white"
          }`}
          aria-label="complete set"
        >
          ✓
        </button>
      </div>
    </div>
  );
}
