import { useEffect, useState } from "react";

interface Props {
  value: number | null;
  step: number;
  min?: number;
  max?: number;
  precision?: number;
  onChange: (value: number | null) => void;
  disabled?: boolean;
  /** used to build accessible names, e.g. "Weight (kg)" */
  label?: string;
}

export default function Stepper({ value, step, min = 0, max = Infinity, precision = 2, onChange, disabled, label }: Props) {
  const [draft, setDraft] = useState(value != null ? String(value) : "");

  // Only resync from external changes (steppers, prefill, previous-value apply) —
  // never fight the user's own in-progress keystrokes.
  useEffect(() => {
    setDraft(value != null ? String(value) : "");
  }, [value]);

  function round(n: number): number {
    const factor = 10 ** precision;
    return Math.round(n * factor) / factor;
  }

  function clamp(n: number): number {
    return Math.min(max, Math.max(min, n));
  }

  function bump(delta: number) {
    const base = value ?? Math.max(min, 0);
    const next = round(clamp(base + delta));
    onChange(next);
  }

  function commitDraft() {
    if (draft.trim() === "") {
      onChange(null);
      return;
    }
    const num = Number(draft);
    if (Number.isNaN(num)) {
      setDraft(value != null ? String(value) : "");
      return;
    }
    const clamped = round(clamp(num));
    setDraft(String(clamped));
    onChange(clamped);
  }

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        disabled={disabled}
        onClick={() => bump(-step)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-xl font-bold text-slate-200 active:bg-slate-700 disabled:opacity-40"
        aria-label={label ? `Decrease ${label}` : "decrease"}
      >
        −
      </button>
      <input
        type="number"
        inputMode="decimal"
        disabled={disabled}
        value={draft}
        aria-label={label}
        onChange={(e) => {
          const raw = e.target.value;
          setDraft(raw);
          // Propagate on every keystroke (unclamped) so parent/Dexie state never lags behind
          // what's on screen — e.g. tapping "complete" right after typing must see the typed
          // value, not a stale pre-edit one. Clamping/rounding is still enforced on blur below.
          if (raw.trim() === "") {
            onChange(null);
            return;
          }
          const num = Number(raw);
          if (!Number.isNaN(num)) onChange(num);
        }}
        onBlur={commitDraft}
        className="h-11 w-16 rounded-xl bg-slate-800 text-center text-lg font-semibold text-white disabled:opacity-60"
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => bump(step)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-xl font-bold text-slate-200 active:bg-slate-700 disabled:opacity-40"
        aria-label={label ? `Increase ${label}` : "increase"}
      >
        +
      </button>
    </div>
  );
}
