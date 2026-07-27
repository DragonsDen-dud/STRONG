import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import type { Exercise, SetEntry, SetOutcome, Session } from "../db/schema";
import { getPreviousSets } from "../lib/progression";
import {
  addSetRow,
  finishSession,
  discardSession,
  swapExercise,
  addExerciseToSession,
  addExercisePermanently,
  canAddPermanently,
} from "../lib/session";
import { isHamstringExercise, flagPainOnSet } from "../lib/hamstringProtocol";
import { checkForPR } from "../lib/pr";
import { computeSessionCompletion } from "../lib/completion";
import { effectiveDurationMin, rawDurationMin } from "../lib/sessionDuration";
import { useSessionStore } from "../store/sessionStore";
import { useElapsedSeconds, formatDuration } from "../lib/useElapsed";
import { requestNotificationPermission } from "../lib/notifications";
import SetRow from "../components/SetRow";
import RestTimer from "../components/RestTimer";
import PRToast from "../components/PRToast";
import ExerciseSwapPicker from "../components/ExerciseSwapPicker";
import AddExercisePicker from "../components/AddExercisePicker";
import AddExerciseScopePrompt from "../components/AddExerciseScopePrompt";
import SetOutcomePrompt from "../components/SetOutcomePrompt";

function SessionDurationEditor({ session }: { session: Session }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const effective = effectiveDurationMin(session);
  const raw = rawDurationMin(session);
  const isOverridden = typeof session.durationOverrideMin === "number";

  async function save() {
    const n = parseInt(draft, 10);
    if (Number.isFinite(n) && n >= 0) {
      await db.sessions.update(session.id!, { durationOverrideMin: n });
    }
    setEditing(false);
  }

  async function resetToTimer() {
    await db.sessions.update(session.id!, { durationOverrideMin: null });
    setEditing(false);
  }

  if (editing) {
    return (
      <div className="mt-1 flex items-center gap-2">
        <input
          type="number"
          inputMode="numeric"
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Session duration in minutes"
          className="h-8 w-20 rounded bg-slate-800 px-2 text-sm text-white"
        />
        <span className="text-xs text-slate-500">min</span>
        <button onClick={save} className="-m-2 p-2 text-xs font-semibold text-accent-light">
          Save
        </button>
        {isOverridden && (
          <button onClick={resetToTimer} className="-m-2 p-2 text-xs text-slate-400">
            Reset to timer
          </button>
        )}
        <button onClick={() => setEditing(false)} className="-m-2 p-2 text-xs text-slate-400">
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => {
        setDraft(effective != null ? String(effective) : "");
        setEditing(true);
      }}
      className="-m-1 mt-0.5 flex items-center gap-1 p-1 text-xs text-slate-400 underline decoration-dotted"
      aria-label="Edit session duration"
    >
      {effective != null ? `${effective} min` : "duration —"}
      {isOverridden && raw != null && <span className="no-underline text-slate-600"> (edited, timer said {raw} min)</span>}
    </button>
  );
}

export default function ActiveSession() {
  const { sessionId } = useParams();
  const id = Number(sessionId);
  const navigate = useNavigate();

  const session = useLiveQuery(() => db.sessions.get(id), [id]);
  const sets = useLiveQuery(() => db.sets.where("sessionId").equals(id).sortBy("order"), [id]);
  const exercises = useLiveQuery(() => db.exercises.toArray(), []);
  const settings = useLiveQuery(() => db.settings.get("app"), []);

  const storeSession = useSessionStore((s) => s.session);
  const isLiveSession = storeSession?.sessionId === id;
  const elapsedSeconds = useElapsedSeconds(isLiveSession ? storeSession!.startedAt : null);

  const [previousByExercise, setPreviousByExercise] = useState<Record<number, SetEntry[]>>({});
  const [prToast, setPrToast] = useState<{ key: number; message: string } | null>(null);
  const [swapping, setSwapping] = useState<Exercise | null>(null);
  const [addingExercise, setAddingExercise] = useState(false);
  const [scopePromptFor, setScopePromptFor] = useState<Exercise | null>(null);
  const [outcomePromptFor, setOutcomePromptFor] = useState<{ set: SetEntry; exercise: Exercise } | null>(null);
  const startRest = useSessionStore((s) => s.startRest);
  const canPermanent = useLiveQuery(() => canAddPermanently(id), [id]);
  const completion = useLiveQuery(() => computeSessionCompletion(id), [id]);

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

  async function completeSet(set: SetEntry, exercise: Exercise, outcome?: SetOutcome) {
    await db.sets.update(set.id!, { completed: true, completedAt: new Date().toISOString(), outcome });
    if (exercise.defaultRestSec > 0) {
      requestNotificationPermission();
      startRest(exercise.id!, exercise.nameEn, exercise.defaultRestSec, outcome);
    }
    if (exercise.category === "strength") {
      const isPR = await checkForPR(exercise.id!, set.id!, set.primary, set.secondary);
      if (isPR) {
        setPrToast({ key: Date.now(), message: `New PR: ${exercise.nameEn} ${set.primary}kg × ${set.secondary}` });
      }
    }
  }

  async function handleComplete(set: SetEntry, exercise: Exercise) {
    const isSetsBased = (exercise.loggableType ?? "sets") === "sets";
    if (settings?.feedbackLoopEnabled && exercise.defaultRestSec > 0 && isSetsBased) {
      setOutcomePromptFor({ set, exercise });
      return;
    }
    await completeSet(set, exercise);
  }

  async function handleOutcomePick(outcome: SetOutcome) {
    if (!outcomePromptFor) return;
    const { set, exercise } = outcomePromptFor;
    setOutcomePromptFor(null);
    await completeSet(set, exercise, outcome);
  }

  function handleOutcomeSkip() {
    if (!outcomePromptFor) return;
    const { set, exercise } = outcomePromptFor;
    setOutcomePromptFor(null);
    completeSet(set, exercise);
  }

  async function handlePainToggle(set: SetEntry, exercise: Exercise, flagged: boolean) {
    await db.sets.update(set.id!, { painFlag: flagged });
    if (flagged) await flagPainOnSet(exercise.id!);
  }

  async function handleFinish() {
    await finishSession(id);
    navigate("/history");
  }

  async function handleDiscard() {
    if (!confirm("Discard this workout? All sets logged in it will be permanently deleted.")) return;
    await discardSession(id);
    navigate("/");
  }

  async function handleSwapPick(newExercise: Exercise) {
    if (!swapping) return;
    await swapExercise(id, swapping.id!, newExercise.id!);
    setSwapping(null);
  }

  function handleAddExercisePick(exercise: Exercise) {
    setAddingExercise(false);
    if (canPermanent) {
      setScopePromptFor(exercise);
    } else {
      addExerciseToSession(id, exercise);
    }
  }

  async function handleAddPermanent() {
    if (!scopePromptFor) return;
    await addExercisePermanently(id, scopePromptFor.id!);
    await addExerciseToSession(id, scopePromptFor);
    setScopePromptFor(null);
  }

  async function handleAddSessionOnly() {
    if (!scopePromptFor) return;
    await addExerciseToSession(id, scopePromptFor);
    setScopePromptFor(null);
  }

  return (
    <div className="mx-auto max-w-md px-4 pt-6 pb-48">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">{session.routineLabel}</h1>
          {isLiveSession && !session.finishedAt ? (
            <p className="text-3xl font-extrabold leading-tight tabular-nums text-accent-light">{formatDuration(elapsedSeconds)}</p>
          ) : (
            <>
              <p className="text-xs text-slate-400">{session.date}</p>
              {session.finishedAt && <SessionDurationEditor session={session} />}
            </>
          )}
        </div>
        {!session.finishedAt && (
          <div className="flex gap-2">
            <button
              onClick={handleDiscard}
              className="min-h-[44px] rounded-full bg-slate-800 px-3 text-sm font-semibold text-slate-300 active:bg-slate-700"
              aria-label="Discard this workout"
            >
              Discard
            </button>
            <button
              onClick={handleFinish}
              className="min-h-[44px] rounded-full bg-accent px-4 text-sm font-semibold text-white active:bg-accent-light"
            >
              Finish
            </button>
          </div>
        )}
      </div>

      {session.finishedAt && completion && completion.overallPct != null && (
        <div className="mb-6 rounded-2xl bg-slate-900 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Avg target completion</p>
          <p className="text-2xl font-bold">{Math.round(completion.overallPct)}%</p>
          {completion.byExercise.length > 1 && (
            <div className="mt-2 flex flex-col gap-1">
              {completion.byExercise.map((e) => (
                <div key={e.exerciseId} className="flex justify-between text-xs text-slate-400">
                  <span>{e.nameEn}</span>
                  <span>{Math.round(e.pct)}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col gap-6">
        {exerciseIds.map((exId) => {
          const exercise = exerciseById.get(exId);
          if (!exercise) return null;
          const exSets = (setsByExercise.get(exId) ?? []).sort((a, b) => a.setIndex - b.setIndex);
          const prevSets = previousByExercise[exId] ?? [];

          return (
            <section key={exId}>
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold">{exercise.nameEn}</h2>
                  <p className="text-xs text-slate-500">{exercise.nameRu}</p>
                  {exercise.notes && <p className="mt-0.5 text-xs italic text-slate-500">{exercise.notes}</p>}
                  {typeof exercise.targetWeightKg === "number" && (
                    <p className="mt-0.5 text-xs font-medium text-amber-400">🎯 Goal: {exercise.targetWeightKg}kg</p>
                  )}
                </div>
                {!session.finishedAt && (
                  <button
                    onClick={() => setSwapping(exercise)}
                    className="-m-2 shrink-0 p-2 text-xs font-medium text-accent-light"
                    aria-label={`Swap ${exercise.nameEn} for a different exercise`}
                  >
                    ⇄ Swap
                  </button>
                )}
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

      {!session.finishedAt && (
        <button
          onClick={() => setAddingExercise(true)}
          className="mt-6 min-h-[52px] w-full rounded-2xl border border-dashed border-slate-700 text-sm font-semibold text-slate-300 active:bg-slate-900"
        >
          + Add Exercise
        </button>
      )}

      <RestTimer />
      {prToast && <PRToast key={prToast.key} message={prToast.message} onDone={() => setPrToast(null)} />}
      {swapping && (
        <ExerciseSwapPicker
          currentExercise={swapping}
          excludeExerciseIds={exerciseIds}
          onPick={handleSwapPick}
          onCancel={() => setSwapping(null)}
        />
      )}
      {addingExercise && (
        <AddExercisePicker
          excludeExerciseIds={exerciseIds}
          onPick={handleAddExercisePick}
          onCancel={() => setAddingExercise(false)}
        />
      )}
      {scopePromptFor && (
        <AddExerciseScopePrompt
          exercise={scopePromptFor}
          routineLabel={session.routineLabel}
          onPermanent={handleAddPermanent}
          onSessionOnly={handleAddSessionOnly}
          onCancel={() => setScopePromptFor(null)}
        />
      )}
      {outcomePromptFor && <SetOutcomePrompt onPick={handleOutcomePick} onSkip={handleOutcomeSkip} />}
    </div>
  );
}
