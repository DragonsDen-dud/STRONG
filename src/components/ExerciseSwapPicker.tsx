import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import type { Exercise } from "../db/schema";

interface Props {
  currentExercise: Exercise;
  /** exerciseIds already present elsewhere in this session — excluded so a swap can't collide with an existing slot */
  excludeExerciseIds: number[];
  onPick: (exercise: Exercise) => void;
  onCancel: () => void;
}

export default function ExerciseSwapPicker({ currentExercise, excludeExerciseIds, onPick, onCancel }: Props) {
  const exercises = useLiveQuery(() => db.exercises.toArray(), []);
  const [search, setSearch] = useState("");
  const [equipmentFilter, setEquipmentFilter] = useState("all");

  const excluded = new Set(excludeExerciseIds);
  const candidates = (exercises ?? []).filter((e) => !excluded.has(e.id!) && e.category === currentExercise.category);
  const suggested = candidates.filter((e) => e.muscleGroup === currentExercise.muscleGroup).slice(0, 5);
  const equipmentOptions = Array.from(new Set(candidates.map((e) => e.equipment).filter((e): e is string => Boolean(e)))).sort();

  const filtered = candidates.filter((e) => {
    if (equipmentFilter !== "all" && e.equipment !== equipmentFilter) return false;
    if (search.trim() === "") return true;
    const q = search.trim().toLowerCase();
    return e.nameEn.toLowerCase().includes(q) || e.nameRu.toLowerCase().includes(q) || e.muscleGroup.toLowerCase().includes(q);
  });

  const showSuggested = search.trim() === "" && equipmentFilter === "all" && suggested.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/60" onClick={onCancel}>
      <div
        className="max-h-[80vh] w-full overflow-y-auto rounded-t-3xl bg-slate-900 p-5"
        style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-700" />
        <h2 className="mb-1 text-lg font-bold">Swap {currentExercise.nameEn}</h2>
        <p className="mb-3 text-xs text-slate-500">Your logged sets and weights carry over to the new exercise.</p>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search exercises…"
          className="mb-3 h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white placeholder:text-slate-500"
        />

        {equipmentOptions.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            <button
              onClick={() => setEquipmentFilter("all")}
              aria-pressed={equipmentFilter === "all"}
              className={`rounded-full px-3 py-1 text-xs font-medium ${equipmentFilter === "all" ? "bg-accent text-white" : "bg-slate-800 text-slate-400"}`}
            >
              All equipment
            </button>
            {equipmentOptions.map((eq) => (
              <button
                key={eq}
                onClick={() => setEquipmentFilter(eq)}
                aria-pressed={equipmentFilter === eq}
                className={`rounded-full px-3 py-1 text-xs font-medium ${equipmentFilter === eq ? "bg-accent text-white" : "bg-slate-800 text-slate-400"}`}
              >
                {eq}
              </button>
            ))}
          </div>
        )}

        {showSuggested && (
          <>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">Suggested — same muscle group</p>
            <div className="mb-4 flex flex-col gap-1.5">
              {suggested.map((e) => (
                <ExerciseOption key={e.id} exercise={e} onClick={() => onPick(e)} />
              ))}
            </div>
          </>
        )}

        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">All {currentExercise.category} exercises</p>
        <div className="flex flex-col gap-1.5">
          {filtered.length === 0 && <p className="text-sm text-slate-500">No exercises match.</p>}
          {filtered.map((e) => (
            <ExerciseOption key={e.id} exercise={e} onClick={() => onPick(e)} />
          ))}
        </div>

        <button onClick={onCancel} className="mt-4 min-h-[44px] w-full rounded-xl text-center text-sm text-slate-400">
          Cancel
        </button>
      </div>
    </div>
  );
}

function ExerciseOption({ exercise, onClick }: { exercise: Exercise; onClick: () => void }) {
  return (
    <button onClick={onClick} className="min-h-[44px] rounded-xl bg-slate-800 px-4 py-3 text-left active:bg-slate-700">
      <div className="font-medium">{exercise.nameEn}</div>
      <div className="text-xs text-slate-500">
        {exercise.nameRu} · {exercise.muscleGroup}
        {exercise.equipment ? ` · ${exercise.equipment}` : ""}
      </div>
    </button>
  );
}
