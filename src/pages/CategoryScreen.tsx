import { useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { createSessionFromRoutine } from "../lib/session";
import { useSessionStore } from "../store/sessionStore";

export default function CategoryScreen() {
  const { routineKey } = useParams();
  const navigate = useNavigate();
  const routine = useLiveQuery(() => db.routines.where("key").equals(routineKey ?? "").first(), [routineKey]);
  const exercises = useLiveQuery(() => db.exercises.toArray(), []);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [starting, setStarting] = useState(false);

  const hasActiveSession = useSessionStore((s) => s.sessionStatus === "active");

  if (!routine) return <div className="p-6 text-center text-slate-400">Loading…</div>;

  const exerciseById = new Map((exercises ?? []).map((e) => [e.id!, e]));
  const hasVariants = (routine.variants?.length ?? 0) > 0;
  const isMultiSelect = Boolean(routine.multiSelect);
  const selectedVariants = (routine.variants ?? []).filter((v) => selectedKeys.includes(v.key));

  const previewIds = hasVariants
    ? Array.from(new Set(selectedVariants.flatMap((v) => v.exerciseIds)))
    : routine.exerciseIds;

  const canStart = !hasActiveSession && !starting && (!hasVariants || selectedVariants.length > 0) && previewIds.length > 0;

  function toggleVariant(key: string) {
    if (isMultiSelect) {
      setSelectedKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
    } else {
      setSelectedKeys([key]);
    }
  }

  async function handleStart() {
    if (!canStart) return;
    setStarting(true);
    try {
      const id = await createSessionFromRoutine(routine!, {
        exerciseIds: previewIds,
        variantLabel: selectedVariants.map((v) => v.nameEn).join(" + ") || undefined,
        variantKey: selectedVariants.map((v) => v.key).join("+") || undefined,
      });
      navigate(`/session/${id}`);
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 pb-8 pt-6">
      <Link to="/" className="-m-2 mb-2 inline-block p-2 text-sm text-slate-400">
        ‹ Back
      </Link>

      <div className="mb-4 flex items-center gap-3">
        <span className="text-4xl">{routine.emoji}</span>
        <div>
          <h1 className="text-xl font-bold">{routine.nameEn}</h1>
          <p className="text-sm text-slate-500">{routine.nameRu}</p>
        </div>
      </div>

      {hasActiveSession && (
        <p className="mb-4 rounded-2xl bg-amber-950/60 px-4 py-3 text-sm text-amber-200 ring-1 ring-amber-800">
          A workout is already in progress — finish or discard it (use the bar at the bottom) before starting another.
        </p>
      )}

      {hasVariants && (
        <div className="mb-5">
          <p className="mb-2 text-sm font-semibold text-slate-300">
            Choose a focus {isMultiSelect && <span className="font-normal text-slate-500">(pick one or more)</span>}
          </p>
          <div className="flex flex-col gap-2">
            {routine.variants!.map((variant) => {
              const isSelected = selectedKeys.includes(variant.key);
              return (
                <button
                  key={variant.key}
                  onClick={() => toggleVariant(variant.key)}
                  aria-pressed={isSelected}
                  className={`min-h-[44px] rounded-xl px-4 py-3 text-left text-sm font-medium ${
                    isSelected ? "bg-accent text-white" : "bg-slate-800 text-slate-300"
                  }`}
                >
                  {isMultiSelect && <span className="mr-2">{isSelected ? "☑" : "☐"}</span>}
                  {variant.nameEn} <span className="text-xs opacity-70">{variant.nameRu}</span>
                  {variant.exerciseIds.length === 0 && (
                    <span className="ml-1.5 text-xs italic text-slate-500">(no exercises tagged yet)</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mb-6">
        <p className="mb-2 text-sm font-semibold text-slate-300">
          Exercises {hasVariants && selectedVariants.length === 0 ? "— pick a focus above" : `(${previewIds.length})`}
        </p>
        <div className="flex flex-col gap-1.5">
          {previewIds.map((exId) => {
            const ex = exerciseById.get(exId);
            if (!ex) return null;
            return (
              <div key={exId} className="rounded-xl bg-slate-900 px-4 py-2.5">
                <p className="text-sm font-medium">{ex.nameEn}</p>
                <p className="text-xs text-slate-500">{ex.nameRu}</p>
              </div>
            );
          })}
          {hasVariants && selectedVariants.length > 0 && previewIds.length === 0 && (
            <p className="text-sm text-slate-500">
              No exercises tagged for this focus yet — try combining it with another, or check back once the exercise library
              grows.
            </p>
          )}
        </div>
      </div>

      <button
        onClick={handleStart}
        disabled={!canStart}
        className="min-h-[52px] w-full rounded-2xl bg-accent text-base font-bold text-white active:bg-accent-light disabled:opacity-40"
      >
        Start Workout
      </button>
    </div>
  );
}
