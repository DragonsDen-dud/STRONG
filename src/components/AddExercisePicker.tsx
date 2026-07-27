import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import type { Exercise } from "../db/schema";

interface Props {
  /** exerciseIds already present in this session — excluded so you can't add a duplicate slot */
  excludeExerciseIds: number[];
  onPick: (exercise: Exercise) => void;
  onCancel: () => void;
}

export default function AddExercisePicker({ excludeExerciseIds, onPick, onCancel }: Props) {
  const exercises = useLiveQuery(() => db.exercises.toArray(), []);
  const [search, setSearch] = useState("");
  const [muscleFilter, setMuscleFilter] = useState("all");

  const excluded = new Set(excludeExerciseIds);
  const candidates = (exercises ?? []).filter((e) => !excluded.has(e.id!));
  const muscleGroups = Array.from(new Set(candidates.map((e) => e.muscleGroup))).sort();

  const filtered = candidates.filter((e) => {
    if (muscleFilter !== "all" && e.muscleGroup !== muscleFilter) return false;
    if (search.trim() === "") return true;
    const q = search.trim().toLowerCase();
    return e.nameEn.toLowerCase().includes(q) || e.nameRu.toLowerCase().includes(q) || e.muscleGroup.toLowerCase().includes(q);
  });

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/60" onClick={onCancel}>
      <div
        className="max-h-[80vh] w-full overflow-y-auto rounded-t-3xl bg-slate-900 p-5"
        style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-700" />
        <h2 className="mb-3 text-lg font-bold">Add Exercise</h2>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search exercises…"
          className="mb-3 h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white placeholder:text-slate-500"
        />

        {muscleGroups.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            <button
              onClick={() => setMuscleFilter("all")}
              aria-pressed={muscleFilter === "all"}
              className={`rounded-full px-3 py-1 text-xs font-medium ${muscleFilter === "all" ? "bg-accent text-white" : "bg-slate-800 text-slate-400"}`}
            >
              All
            </button>
            {muscleGroups.map((mg) => (
              <button
                key={mg}
                onClick={() => setMuscleFilter(mg)}
                aria-pressed={muscleFilter === mg}
                className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${muscleFilter === mg ? "bg-accent text-white" : "bg-slate-800 text-slate-400"}`}
              >
                {mg}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          {filtered.length === 0 && <p className="text-sm text-slate-500">No exercises match.</p>}
          {filtered.map((e) => (
            <button
              key={e.id}
              onClick={() => onPick(e)}
              className="min-h-[44px] rounded-xl bg-slate-800 px-4 py-3 text-left active:bg-slate-700"
            >
              <div className="font-medium">{e.nameEn}</div>
              <div className="text-xs text-slate-500">
                {e.nameRu} · {e.muscleGroup}
                {e.equipment ? ` · ${e.equipment}` : ""}
              </div>
            </button>
          ))}
        </div>

        <button onClick={onCancel} className="mt-4 min-h-[44px] w-full rounded-xl text-center text-sm text-slate-400">
          Cancel
        </button>
      </div>
    </div>
  );
}
