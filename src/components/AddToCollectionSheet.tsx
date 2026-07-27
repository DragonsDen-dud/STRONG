import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import type { Exercise } from "../db/schema";
import { getCustomCollections, addExerciseToCollection, createCollectionWithExercise } from "../lib/collections";

interface Props {
  exercise: Exercise;
  onDone: () => void;
  onCancel: () => void;
}

export default function AddToCollectionSheet({ exercise, onDone, onCancel }: Props) {
  const collections = useLiveQuery(() => getCustomCollections(), []);
  const [creating, setCreating] = useState(false);
  const [nameEn, setNameEn] = useState("");
  const [nameRu, setNameRu] = useState("");

  async function handleAddTo(routineId: number) {
    await addExerciseToCollection(routineId, exercise.id!);
    onDone();
  }

  async function handleCreate() {
    if (nameEn.trim() === "") return;
    await createCollectionWithExercise(nameEn.trim(), nameRu.trim(), exercise.id!);
    onDone();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/60" onClick={onCancel}>
      <div
        className="max-h-[80vh] w-full overflow-y-auto rounded-t-3xl bg-slate-900 p-5"
        style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-700" />
        <h2 className="mb-1 text-lg font-bold">Add to collection</h2>
        <p className="mb-4 text-xs text-slate-500">{exercise.nameEn}</p>

        {!creating ? (
          <>
            <div className="mb-3 flex flex-col gap-1.5">
              {collections?.length === 0 && <p className="text-sm text-slate-500">No collections yet — create your first one below.</p>}
              {collections?.map((c) => (
                <button
                  key={c.id}
                  onClick={() => handleAddTo(c.id!)}
                  className="min-h-[48px] rounded-xl bg-slate-800 px-4 py-2.5 text-left text-sm font-medium active:bg-slate-700"
                >
                  {c.emoji} {c.nameEn}
                  {c.exerciseIds.includes(exercise.id!) && <span className="ml-2 text-xs text-accent-light">already added</span>}
                </button>
              ))}
            </div>
            <button
              onClick={() => setCreating(true)}
              className="min-h-[48px] w-full rounded-xl border border-dashed border-slate-700 text-sm font-semibold text-slate-300 active:bg-slate-800"
            >
              + New collection
            </button>
          </>
        ) : (
          <div className="flex flex-col gap-2">
            <input
              type="text"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="Collection name (English)"
              aria-label="Collection name in English"
              autoFocus
              className="h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white placeholder:text-slate-500"
            />
            <input
              type="text"
              value={nameRu}
              onChange={(e) => setNameRu(e.target.value)}
              placeholder="Название (Russian, optional)"
              aria-label="Collection name in Russian"
              className="h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white placeholder:text-slate-500"
            />
            <div className="mt-1 flex gap-2">
              <button
                onClick={handleCreate}
                disabled={nameEn.trim() === ""}
                className="min-h-[48px] flex-1 rounded-xl bg-accent text-sm font-semibold text-white active:bg-accent-light disabled:opacity-40"
              >
                Create & add
              </button>
              <button onClick={() => setCreating(false)} className="min-h-[48px] rounded-xl px-4 text-sm text-slate-400">
                Back
              </button>
            </div>
          </div>
        )}

        <button onClick={onCancel} className="mt-4 min-h-[44px] w-full rounded-xl text-center text-sm text-slate-400">
          Cancel
        </button>
      </div>
    </div>
  );
}
