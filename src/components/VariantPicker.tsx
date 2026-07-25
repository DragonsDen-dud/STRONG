import type { Routine } from "../db/schema";

type RoutineVariant = NonNullable<Routine["variants"]>[number];

interface Props {
  routine: Routine;
  onPick: (variant: RoutineVariant) => void;
  onCancel: () => void;
}

export default function VariantPicker({ routine, onPick, onCancel }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/60" onClick={onCancel}>
      <div
        className="w-full rounded-t-3xl bg-slate-900 p-5 pb-10"
        style={{ paddingBottom: "calc(2.5rem + env(safe-area-inset-bottom))" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-700" />
        <h2 className="mb-4 text-lg font-bold">
          {routine.emoji} {routine.nameEn}
        </h2>
        <div className="flex flex-col gap-2">
          {routine.variants?.map((variant) => (
            <button
              key={variant.key}
              onClick={() => onPick(variant)}
              className="rounded-xl bg-slate-800 px-4 py-4 text-left text-base font-medium active:bg-slate-700"
            >
              {variant.nameEn}
            </button>
          ))}
        </div>
        <button onClick={onCancel} className="mt-4 w-full rounded-xl py-3 text-center text-sm text-slate-400">
          Cancel
        </button>
      </div>
    </div>
  );
}
