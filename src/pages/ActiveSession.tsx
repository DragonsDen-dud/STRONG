import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import type { Exercise, SetEntry } from "../db/schema";
import { getPreviousSets } from "../lib/progression";
import { addSetRow, finishSession } from "../lib/session";
import { isHamstringExercise, flagPainOnSet } from "../lib/hamstringProtocol";
import { checkForPR } from "../lib/pr";
import SetRow from "../components/SetRow";
import RestTimer from "../components/RestTimer";
import PRToast from "../components/PRToast";

export default function ActiveSession() {
  const { sessionId } = useParams();
  const id = Number(sessionId);
  const navigate = useNavigate();

  const session = useLiveQuery(() => db.sessions.get(id), [id]);
  const sets = useLiveQuery(() => db.sets.where("sessionId").equals(id).sortBy("order"), [id]);
  const exercises = useLiveQuery(() => db.exercises.toArray(), []);

  const [previousByExercise, setPreviousByExercise] = useState<Record<number, SetEntry[]>>({});
  const [rest, setRest] = useState<{ key: number; seconds: number } | null>(null);
  const [prToast, setPrToast] = useState<{ key: number; message: string } | null>(null);

  const exerciseById = useMemo(() => {
    const map = new Map<number, Exercise>();
    exercises?.forEach((e) => map.set(e.id!, e));
    return map;
  }, [exercises]);

  const exerciseIds = useMemo(() => {
    if (!sets) return [];
    const seen: number[] = [];
    for (const s of sets) if (!seen.includes(s.exerciseId)) seen.push(s.exerciseId);
    return seen;
  }, [sets]);

  useEffect(() => {
    if (!session || exerciseIds.length === 0) return;
    let cancelled = false;
    (async () => {
      const entries = await Promise.all(
        exerciseIds.map(async (exId) => {
          const prev = await getPreviousSets(exId, session.date);
          return [exId, prev?.sets ?? []] as const;
        })
      );
      if (!cancelled) setPreviousByExercise(Object.fromEntries(entries));
    })();
    return () => {
      cancelled = true;
    };
  }, [session, exerciseIds]);

  if (!session || !sets || !exercises) {
    return <div className="p-6 text-center text-slate-400">Loading…</div>;
  }

  const setsByExercise = new Map<number, SetEntry[]>();
  for (const s of sets) {
    const arr = setsByExercise.get(s.exerciseId) ?? [];
    arr.push(s);
    setsByExercise.set(s.exerciseId, arr);
  }

  async function handleComplete(set: SetEntry, exercise: Exercise) {
    await db.sets.update(set.id!, { completed: true, completedAt: new Date().toISOString() });
    if (exercise.defaultRestSec > 0) {
      setRest({ key: Date.now(), seconds: exercise.defaultRestSec });
    }
    if (exercise.category === "strength") {
      const isPR = await checkForPR(exercise.id!, set.id!, set.primary, set.secondary);
      if (isPR) {
        setPrToast({ key: Date.now(), message: `New PR: ${exercise.nameEn} ${set.primary}kg × ${set.secondary}` });
      }
    }
  }

  async function handlePainToggle(set: SetEntry, exercise: Exercise, flagged: boolean) {
    await db.sets.update(set.id!, { painFlag: flagged });
    if (flagged) await flagPainOnSet(exercise.id!);
  }

  async function handleFinish() {
    await finishSession(id);
    navigate("/history");
  }

  return (
    <div className="mx-auto max-w-md px-4 pt-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">{session.routineLabel}</h1>
          <p className="text-xs text-slate-400">{session.date}</p>
        </div>
        {!session.finishedAt && (
          <button
            onClick={handleFinish}
            className="min-h-[44px] rounded-full bg-accent px-4 text-sm font-semibold text-white active:bg-accent-light"
          >
            Finish
          </button>
        )}
      </div>

      <div className="flex flex-col gap-6">
        {exerciseIds.map((exId) => {
          const exercise = exerciseById.get(exId);
          if (!exercise) return null;
          const exSets = (setsByExercise.get(exId) ?? []).sort((a, b) => a.setIndex - b.setIndex);
          const prevSets = previousByExercise[exId] ?? [];

          return (
            <section key={exId}>
              <div className="mb-2">
                <h2 className="text-base font-semibold">{exercise.nameEn}</h2>
                <p className="text-xs text-slate-500">{exercise.nameRu}</p>
                {exercise.notes && <p className="mt-0.5 text-xs italic text-slate-500">{exercise.notes}</p>}
              </div>
              <div className="flex flex-col gap-2">
                {exSets.map((set) => (
                  <SetRow
                    key={set.id}
                    exercise={exercise}
                    set={set}
                    previous={prevSets[set.setIndex - 1]}
                    onUpdate={(patch) => db.sets.update(set.id!, patch)}
                    onComplete={() => (set.completed ? db.sets.update(set.id!, { completed: false }) : handleComplete(set, exercise))}
                    onDelete={() => db.sets.delete(set.id!)}
                    showPainToggle={isHamstringExercise(exercise)}
                    onTogglePain={(flagged) => handlePainToggle(set, exercise, flagged)}
                  />
                ))}
              </div>
              <button
                onClick={() => addSetRow(id, exercise)}
                className="mt-2 min-h-[44px] w-full rounded-xl border border-dashed border-slate-700 text-sm text-slate-400 active:bg-slate-900"
                aria-label={`Add set to ${exercise.nameEn}`}
              >
                + Add set
              </button>
            </section>
          );
        })}
      </div>

      {rest && <RestTimer key={rest.key} seconds={rest.seconds} onDone={() => setRest(null)} />}
      {prToast && <PRToast key={prToast.key} message={prToast.message} onDone={() => setPrToast(null)} />}
    </div>
  );
}
