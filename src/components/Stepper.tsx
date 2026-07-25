interface Props {
  value: number | null;
  step: number;
  min?: number;
  precision?: number;
  onChange: (value: number | null) => void;
  disabled?: boolean;
}

export default function Stepper({ value, step, min = 0, precision = 2, onChange, disabled }: Props) {
  function round(n: number): number {
    const factor = 10 ** precision;
    return Math.round(n * factor) / factor;
  }

  function bump(delta: number) {
    const base = value ?? 0;
    const next = round(Math.max(min, base + delta));
    onChange(next);
  }

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        disabled={disabled}
        onClick={() => bump(-step)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-xl font-bold text-slate-200 active:bg-slate-700 disabled:opacity-40"
        aria-label="decrease"
      >
        −
      </button>
      <input
        type="number"
        inputMode="decimal"
        disabled={disabled}
        value={value ?? ""}
        onChange={(e) => {
          const raw = e.target.value;
          onChange(raw === "" ? null : Number(raw));
        }}
        className="h-11 w-16 rounded-xl bg-slate-800 text-center text-lg font-semibold text-white disabled:opacity-60"
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => bump(step)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-xl font-bold text-slate-200 active:bg-slate-700 disabled:opacity-40"
        aria-label="increase"
      >
        +
      </button>
    </div>
  );
}
