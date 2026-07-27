import { useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import ProgressChart from "../components/ProgressChart";

export default function ExerciseProgress() {
  const { exerciseId } = useParams();
  const id = Number(exerciseId);

  const exercise = useLiveQuery(() => db.exercises.get(id), [id]);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState("");
  const sets = useLiveQuery(
    () =>
      db.sets
        .where("exerciseId")
        .equals(id)
        .and((s) => s.completed)
        .sortBy("date"),
    [id]
  );

  const byDate = useMemo(() => {
    if (!sets) return [];
    const map = new Map<string, typeof sets>();
    for (const s of sets) {
      const arr = map.get(s.date) ?? [];
      arr.push(s);
      map.set(s.date, arr);
    }
    return [...map.entries()].sort(([a], [b]) => (a < b ? -1 : 1));
  }, [sets]);

  const chartPoints = useMemo(() => {
    if (!exercise) return [];
    return byDate.map(([date, daySets]) => {
      const isStrength = exercise.category === "strength";
      const value = isStrength
        ? Math.max(...daySets.map((s) => s.primary ?? 0))
        : Math.max(...daySets.map((s) => s.secondary ?? s.primary ?? 0));
      return { date, value };
    });
  }, [byDate, exercise]);

  if (!exercise) return <div className="p-6 text-center text-slate-400">Loading…</div>;

  const loggableType = exercise.loggableType ?? "sets";
  const unit = loggableType === "duration" ? "s" : exercise.category === "strength" ? "kg" : exercise.category === "cardio" ? "min" : "";
  const showChart = loggableType !== "completion";
  const bestWeight = chartPoints.length > 0 ? Math.max(...chartPoints.map((p) => p.value)) : null;
  const hasGoal = exercise.category === "strength" && typeof exercise.targetWeightKg === "number";
  // Pull-ups/dips-style exercises log "Added weight" rather than total weight — bodyweight-only
  // (0 added) is a meaningful, intentional goal for these, not just an empty/invalid value.
  const isAddedWeightExercise = exercise.fieldLabels[0] === "Added weight (kg)";
  const isBodyweightOnlyGoal = hasGoal && exercise.targetWeightKg === 0;

  function startEditGoal() {
    setGoalInput(typeof exercise!.targetWeightKg === "number" && exercise!.targetWeightKg > 0 ? String(exercise!.targetWeightKg) : "");
    setEditingGoal(true);
  }

  async function saveGoal() {
    const value = parseFloat(goalInput);
    if (!Number.isFinite(value) || value < 0) return;
    await db.exercises.update(id, { targetWeightKg: value });
    setEditingGoal(false);
  }

  async function saveBodyweightOnlyGoal() {
    await db.exercises.update(id, { targetWeightKg: 0 });
    setEditingGoal(false);
  }

  async function clearGoal() {
    await db.exercises.update(id, { targetWeightKg: null });
    setEditingGoal(false);
  }

  return (
    <div className="mx-auto max-w-md px-4 pt-6">
      <Link to="/history" className="-m-2 mb-1 inline-block p-2 text-sm text-slate-400">
        ‹ Back
      </Link>
      <h1 className="text-xl font-bold">{exercise.nameEn}</h1>
      <p className="mb-4 text-sm text-slate-500">{exercise.nameRu}</p>

      {exercise.category === "strength" && (
        <div className="mb-4 rounded-2xl bg-slate-900 p-4">
          {editingGoal ? (
            <div className="flex flex-col gap-2">
              {isAddedWeightExercise && (
                <div className="mb-1 flex gap-1.5">
                  <button
                    onClick={saveBodyweightOnlyGoal}
                    aria-pressed={isBodyweightOnlyGoal}
                    className={`min-h-[44px] flex-1 rounded-xl text-sm font-semibold ${
                      isBodyweightOnlyGoal ? "bg-accent text-white" : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    Bodyweight only
                  </button>
                  <span className="flex items-center text-xs text-slate-500">or ↓</span>
                </div>
              )}
              <label htmlFor="goal-input" className="text-sm font-semibold text-slate-300">
                {isAddedWeightExercise ? "Added weight goal (kg)" : "Goal weight (kg)"}
              </label>
              <input
                id="goal-input"
                type="number"
                inputMode="decimal"
                step="0.5"
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                placeholder="e.g. 60"
                className="h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white placeholder:text-slate-500"
              />
              <div className="flex gap-2">
                <button
                  onClick={saveGoal}
                  className="min-h-[44px] flex-1 rounded-xl bg-accent text-sm font-semibold text-white active:bg-accent-light"
                >
                  Save
                </button>
                {hasGoal && (
                  <button
                    onClick={clearGoal}
                    className="min-h-[44px] rounded-xl bg-slate-800 px-4 text-sm text-slate-300 active:bg-slate-700"
                  >
                    Clear
                  </button>
                )}
                <button
                  onClick={() => setEditingGoal(false)}
                  className="min-h-[44px] rounded-xl px-4 text-sm text-slate-400"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : hasGoal ? (
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">🎯 Goal</p>
                {isBodyweightOnlyGoal ? (
                  <p className="text-lg font-bold">Bodyweight only</p>
                ) : (
                  <p className="text-lg font-bold">
                    {exercise.targetWeightKg}kg
                    {bestWeight !== null && (
                      <span className="ml-2 text-sm font-normal text-slate-400">
                        {bestWeight >= exercise.targetWeightKg!
                          ? "— reached! 🎉"
                          : `— ${(exercise.targetWeightKg! - bestWeight).toFixed(1)}kg to go`}
                      </span>
                    )}
                  </p>
                )}
              </div>
              <button
                onClick={startEditGoal}
                className="-m-2 shrink-0 p-2 text-xs font-medium text-accent-light"
                aria-label="Edit goal weight"
              >
                Edit
              </button>
            </div>
          ) : (
            <button
              onClick={startEditGoal}
              className="min-h-[44px] w-full rounded-xl border border-dashed border-slate-700 text-sm text-slate-400 active:bg-slate-800"
            >
              + Set a goal weight
            </button>
          )}
        </div>
      )}

      {showChart && chartPoints.length > 0 ? (
        <div className="mb-6 rounded-2xl bg-slate-900 p-4">
          <ProgressChart points={chartPoints} unit={unit} />
        </div>
      ) : loggableType !== "completion" ? (
        <p className="mb-6 text-sm text-slate-500">No completed sets logged yet.</p>
      ) : null}

      {(exercise.executionSteps || exercise.commonMistakes || exercise.coachingCues || exercise.hypertrophyNotes || exercise.belongsToFlow) && (
        <div className="mb-6 rounded-2xl bg-slate-900 p-4">
          <h2 className="mb-2 text-sm font-semibold text-slate-300">Exercise info</h2>
          {exercise.belongsToFlow && (
            <p className="mb-2 text-xs text-teal-400">
              Part of: {exercise.belongsToFlow} — pick just this pose, or browse the Gallery for the whole flow.
            </p>
          )}
          {(exercise.hamstringCaution || exercise.shoulderCaution) && (
            <p className="mb-2 text-xs font-semibold text-amber-400">
              ⚠️ {exercise.hamstringCaution ? "Hamstring caution" : "Shoulder caution"} — progress carefully, stop on sharp pain.
            </p>
          )}
          {exercise.executionSteps && (
            <p className="mb-2 text-xs text-slate-400">
              <span className="font-semibold text-slate-300">Execution: </span>
              {exercise.executionSteps}
            </p>
          )}
          {exercise.commonMistakes && (
            <p className="mb-2 text-xs text-slate-400">
              <span className="font-semibold text-slate-300">Common mistakes: </span>
              {exercise.commonMistakes}
            </p>
          )}
          {exercise.coachingCues && (
            <p className="mb-2 text-xs text-slate-400">
              <span className="font-semibold text-slate-300">Cues: </span>
              {exercise.coachingCues}
            </p>
          )}
          {exercise.hypertrophyNotes && (
            <p className="text-xs text-slate-400">
              <span className="font-semibold text-slate-300">Why: </span>
              {exercise.hypertrophyNotes}
            </p>
          )}
        </div>
      )}

      <h2 className="mb-2 text-sm font-semibold text-slate-400">All sessions (table view)</h2>
      <div className="flex flex-col gap-2">
        {byDate
          .slice()
          .reverse()
          .map(([date, daySets]) => (
            <div key={date} className="rounded-xl bg-slate-900 px-4 py-2.5">
              <div className="text-xs text-slate-500">{date}</div>
              <div className="text-sm">
                {daySets
                  .sort((a, b) => a.setIndex - b.setIndex)
                  .map((s) => {
                    if (loggableType === "completion") return "done";
                    if (loggableType === "duration") return `${s.primary ?? "?"}s`;
                    return exercise.category === "strength"
                      ? `${s.secondary ?? "?"}@${s.primary ?? "?"}kg`
                      : `${s.primary ?? "-"}km/${s.secondary ?? "-"}min`;
                  })
                  .join(", ")}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
