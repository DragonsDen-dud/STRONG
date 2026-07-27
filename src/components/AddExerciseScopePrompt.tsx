import type { Exercise } from "../db/schema";

interface Props {
  exercise: Exercise;
  routineLabel: string;
  onPermanent: () => void;
  onSessionOnly: () => void;
  onCancel: () => void;
}

export default function AddExerciseScopePrompt({ exercise, routineLabel, onPermanent, onSessionOnly, onCancel }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/60" onClick={onCancel}>
      <div
        className="w-full rounded-t-3xl bg-slate-900 p-5"
        style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-700" />
        <h2 className="mb-1 text-lg font-bold">Add {exercise.nameEn}</h2>
        <p className="mb-4 text-sm text-slate-400">
          Add it permanently to <span className="font-semibold text-slate-300">{routineLabel}</span> going forward, or just for
          today's session?
        </p>

        <div className="flex flex-col gap-2">
          <button
            onClick={onPermanent}
            className="min-h-[52px] w-full rounded-2xl bg-accent text-base font-bold text-white active:bg-accent-light"
          >
            Add permanently to {routineLabel}
          </button>
          <button
            onClick={onSessionOnly}
            className="min-h-[52px] w-full rounded-2xl bg-slate-800 text-sm font-semibold text-slate-200 active:bg-slate-700"
          >
            Just for this session
          </button>
          <button onClick={onCancel} className="mt-1 min-h-[44px] w-full rounded-xl text-center text-sm text-slate-400">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
