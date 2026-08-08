import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import type { Exercise, SetEntry } from "../db/schema";
import { addSetRow, discardSession, updateSessionDate } from "../lib/session";
import { computeSessionCompletion } from "../lib/completion";
import { effectiveDurationMin, rawDurationMin } from "../lib/sessionDuration";

/**
 * Optimistic-local-state checkbox: reflects the tap immediately instead of waiting on the
 * Dexie live-query round-trip, which otherwise has a real, visible ~50ms window where the
 * checkbox reverts to its old value before the write is observed back — the same class of
 * controlled-input staleness the Stepper's live-keystroke-sync fix addressed earlier.
 */
function DoneCheckbox({ setId, completed, setIndex }: { setId: number; completed: boolean; setIndex: number }) {
  const [local, setLocal] = useState(completed);

  // Resync from external changes (another device, set recreated), never fight the user's own in-flight tap.
  useEffect(() => {
    setLocal(completed);
  }, [completed]);

  return (
    <input
      type="checkbox"
      checked={local}
      onChange={(e) => {
        const next = e.target.checked;
        setLocal(next);
        db.sets.update(setId, { completed: next });
      }}
      aria-label={`Mark set ${setIndex} ${local ? "incomplete" : "complete"}`}
      className="h-5 w-5 accent-accent"
    />
  );
}

/**
 * Compact, overview-oriented surface for correcting a FINISHED session's record — a scannable
 * table of exercise -> sets, directly editable inline. Genuinely separate from LiveSession
 * (Tier K): no rest timer, no "what's next" flow, no feedback-loop prompts, no wake lock, no
 * stepper-and-checkmark workflow. Saving here writes straight to the historical record.
 */
export default function EditSessionView({ id }: { id: number }) {
  const navigate = useNavigate();

  const session = useLiveQuery(() => db.sessions.get(id), [id]);
  const sets = useLiveQuery(() => db.sets.where("sessionId").equals(id).sortBy("order"), [id]);
  const exercises = useLiveQuery(() => db.exercises.toArray(), []);
  const completion = useLiveQuery(() => computeSessionCompletion(id), [id]);

  const [durationEditing, setDurationEditing] = useState(false);
  const [durationDraft, setDurationDraft] = useState("");
  const [notesDraft, setNotesDraft] = useState<string | null>(null);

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

  if (!session || !sets || !exercises) {
    return <div className="p-6 text-center text-slate-400">Loading…</div>;
  }

  const setsByExercise = new Map<number, SetEntry[]>();
  for (const s of sets) {
    const arr = setsByExercise.get(s.exerciseId) ?? [];
    arr.push(s);
    setsByExercise.set(s.exerciseId, arr);
  }

  function updateCell(setId: number, field: "primary" | "secondary" | "tertiary" | "targetReps", raw: string) {
    const trimmed = raw.trim();
    if (trimmed === "") {
      db.sets.update(setId, { [field]: null });
      return;
    }
    const value = parseFloat(trimmed);
    if (!Number.isFinite(value)) return;
    db.sets.update(setId, { [field]: value });
  }

  function startDurationEdit() {
    const effective = effectiveDurationMin(session!);
    setDurationDraft(effective != null ? String(effective) : "");
    setDurationEditing(true);
  }

  async function saveDuration() {
    const n = parseInt(durationDraft, 10);
    if (Number.isFinite(n) && n >= 0) {
      await db.sessions.update(id, { durationOverrideMin: n });
    }
    setDurationEditing(false);
  }

  async function resetDuration() {
    await db.sessions.update(id, { durationOverrideMin: null });
    setDurationEditing(false);
  }

  async function saveNotes() {
    if (notesDraft == null) return;
    await db.sessions.update(id, { notes: notesDraft.trim() || undefined });
  }

  async function handleDeleteSession() {
    if (!confirm(`Delete this ${session!.routineLabel} session? All sets logged in it will be permanently deleted.`)) return;
    await discardSession(id);
    navigate("/history");
  }

  const effective = effectiveDurationMin(session);
  const raw = rawDurationMin(session);
  const isOverridden = typeof session.durationOverrideMin === "number";

  return (
    <div className="mx-auto max-w-md px-4 pb-10 pt-6">
      <Link to="/history" className="-m-2 mb-2 inline-block p-2 text-sm text-slate-400">
        ‹ Back to History
      </Link>
      <h1 className="text-xl font-bold">{session.routineLabel}</h1>
      <p className="mb-4 text-xs text-slate-500">Editing a finished session — changes save directly to the record.</p>

      <div className="mb-4 flex flex-col gap-3 rounded-2xl bg-slate-900 p-4">
        <div>
          <label htmlFor="session-date" className="mb-1 block text-xs font-semibold text-slate-300">
            Date
          </label>
          <input
            id="session-date"
            type="date"
            value={session.date}
            onChange={(e) => updateSessionDate(id, e.target.value)}
            className="h-10 w-full rounded-xl bg-slate-800 px-3 text-sm text-white"
          />
        </div>

        <div>
          <p className="mb-1 text-xs font-semibold text-slate-300">Duration</p>
          {durationEditing ? (
            <div className="flex items-center gap-2">
              <input
                type="number"
                inputMode="numeric"
                autoFocus
                value={durationDraft}
                onChange={(e) => setDurationDraft(e.target.value)}
                onFocus={(e) => e.currentTarget.select()}
                aria-label="Session duration in minutes"
                className="h-9 w-20 rounded-xl bg-slate-800 px-2 text-sm text-white"
              />
              <span className="text-xs text-slate-500">min</span>
              <button onClick={saveDuration} className="-m-2 p-2 text-xs font-semibold text-accent-light">
                Save
              </button>
              {isOverridden && (
                <button onClick={resetDuration} className="-m-2 p-2 text-xs text-slate-400">
                  Reset to timer
                </button>
              )}
              <button onClick={() => setDurationEditing(false)} className="-m-2 p-2 text-xs text-slate-400">
                Cancel
              </button>
            </div>
          ) : (
            <button onClick={startDurationEdit} className="text-sm text-white underline decoration-dotted" aria-label="Edit session duration">
              {effective != null ? `${effective} min` : "—"}
              {isOverridden && raw != null && <span className="ml-1 text-xs text-slate-500 no-underline">(edited, timer said {raw} min)</span>}
            </button>
          )}
        </div>

        <div>
          <label htmlFor="session-notes" className="mb-1 block text-xs font-semibold text-slate-300">
            Notes
          </label>
          <textarea
            id="session-notes"
            value={notesDraft ?? session.notes ?? ""}
            onChange={(e) => setNotesDraft(e.target.value)}
            onBlur={saveNotes}
            rows={2}
            placeholder="Optional notes about this session…"
            className="w-full rounded-xl bg-slate-800 px-3 py-2 text-sm text-white placeholder:text-slate-500"
          />
        </div>
      </div>

      {completion && completion.overallPct != null && (
        <div className="mb-4 rounded-2xl bg-slate-900 p-4">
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

      <div className="flex flex-col gap-5">
        {exerciseIds.map((exId) => {
          const exercise = exerciseById.get(exId);
          if (!exercise) return null;
          const exSets = (setsByExercise.get(exId) ?? []).sort((a, b) => a.setIndex - b.setIndex);
          const loggableType = exercise.loggableType ?? "sets";
          const [labelA, labelB, labelC] = exercise.fieldLabels;
          const showA = labelA !== "-" && loggableType !== "completion";
          const showB = labelB !== "-" && loggableType !== "completion";
          const showC = labelC !== "-" && loggableType !== "completion";
          const showTarget = exercise.category === "strength" && loggableType === "sets";

          return (
            <section key={exId}>
              <h2 className="mb-1.5 text-sm font-semibold">{exercise.nameEn}</h2>
              <div className="overflow-x-auto rounded-2xl bg-slate-900">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-slate-500">
                      <th className="px-2 py-2 text-left">Set</th>
                      {showA && <th className="px-1 py-2 text-left">{labelA}</th>}
                      {showB && <th className="px-1 py-2 text-left">{labelB}</th>}
                      {showTarget && <th className="px-1 py-2 text-left">Target</th>}
                      {showC && <th className="px-1 py-2 text-left">{labelC}</th>}
                      <th className="px-1 py-2 text-left">Done</th>
                      <th className="px-2 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {exSets.map((set) => (
                      <tr key={set.id} className="border-t border-slate-800">
                        <td className="px-2 py-1.5 text-slate-400">{set.setIndex}</td>
                        {showA && (
                          <td className="px-1 py-1.5">
                            <input
                              type="number"
                              inputMode="decimal"
                              value={set.primary ?? ""}
                              onChange={(e) => updateCell(set.id!, "primary", e.target.value)}
                              aria-label={`${labelA} for set ${set.setIndex}`}
                              className="h-8 w-14 rounded bg-slate-800 px-1.5 text-white"
                            />
                          </td>
                        )}
                        {showB && (
                          <td className="px-1 py-1.5">
                            <input
                              type="number"
                              inputMode="decimal"
                              value={set.secondary ?? ""}
                              onChange={(e) => updateCell(set.id!, "secondary", e.target.value)}
                              aria-label={`${labelB} for set ${set.setIndex}`}
                              className="h-8 w-14 rounded bg-slate-800 px-1.5 text-white"
                            />
                          </td>
                        )}
                        {showTarget && (
                          <td className="px-1 py-1.5">
                            <input
                              type="number"
                              inputMode="numeric"
                              value={set.targetReps ?? ""}
                              onChange={(e) => updateCell(set.id!, "targetReps", e.target.value)}
                              aria-label={`Target reps for set ${set.setIndex}`}
                              className="h-8 w-14 rounded bg-slate-800 px-1.5 text-white"
                            />
                          </td>
                        )}
                        {showC && (
                          <td className="px-1 py-1.5">
                            <input
                              type="number"
                              inputMode="decimal"
                              value={set.tertiary ?? ""}
                              onChange={(e) => updateCell(set.id!, "tertiary", e.target.value)}
                              aria-label={`${labelC} for set ${set.setIndex}`}
                              className="h-8 w-14 rounded bg-slate-800 px-1.5 text-white"
                            />
                          </td>
                        )}
                        <td className="px-1 py-1.5">
                          <DoneCheckbox setId={set.id!} completed={set.completed} setIndex={set.setIndex} />
                        </td>
                        <td className="px-2 py-1.5">
                          <button
                            onClick={() => db.sets.delete(set.id!)}
                            className="text-slate-500"
                            aria-label={`Delete set ${set.setIndex}`}
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                onClick={() => addSetRow(id, exercise)}
                className="mt-1.5 min-h-[40px] w-full rounded-xl border border-dashed border-slate-700 text-xs text-slate-400 active:bg-slate-900"
                aria-label={`Add set to ${exercise.nameEn}`}
              >
                + Add set
              </button>
            </section>
          );
        })}
      </div>

      <button
        onClick={handleDeleteSession}
        className="mt-6 min-h-[48px] w-full rounded-2xl bg-rose-950 text-sm font-semibold text-rose-300 active:bg-rose-900"
      >
        Delete this session
      </button>
    </div>
  );
}
