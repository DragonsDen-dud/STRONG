import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { createCustomSession } from "../lib/session";
import { saveCustomTemplate } from "../lib/customWorkout";
import { useSessionStore } from "../store/sessionStore";

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

export default function CustomWorkoutBuilder() {
  const navigate = useNavigate();
  const exercises = useLiveQuery(() => db.exercises.toArray(), []);
  const [search, setSearch] = useState("");
  const [muscleFilter, setMuscleFilter] = useState("all");
  const [selected, setSelected] = useState<number[]>([]);
  const [saveAsTemplate, setSaveAsTemplate] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [templateNameRu, setTemplateNameRu] = useState("");
  const [starting, setStarting] = useState(false);
  const [backfillMode, setBackfillMode] = useState(false);
  const [backfillDate, setBackfillDate] = useState(() => daysAgoIso(1));

  const hasActiveSession = useSessionStore((s) => s.sessionStatus === "active");

  const exerciseById = new Map((exercises ?? []).map((e) => [e.id!, e]));
  const muscleGroups = Array.from(new Set((exercises ?? []).map((e) => e.muscleGroup))).sort();

  const filtered = (exercises ?? []).filter((e) => {
    if (selected.includes(e.id!)) return false;
    if (muscleFilter !== "all" && e.muscleGroup !== muscleFilter) return false;
    if (search.trim() === "") return true;
    const q = search.trim().toLowerCase();
    return e.nameEn.toLowerCase().includes(q) || e.nameRu.toLowerCase().includes(q);
  });

  function addExercise(id: number) {
    setSelected((prev) => [...prev, id]);
  }
  function removeExercise(id: number) {
    setSelected((prev) => prev.filter((x) => x !== id));
  }
  function moveUp(index: number) {
    if (index === 0) return;
    setSelected((prev) => {
      const next = [...prev];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next;
    });
  }
  function moveDown(index: number) {
    setSelected((prev) => {
      if (index === prev.length - 1) return prev;
      const next = [...prev];
      [next[index], next[index + 1]] = [next[index + 1], next[index]];
      return next;
    });
  }

  const canStart =
    (backfillMode || !hasActiveSession) &&
    !starting &&
    selected.length > 0 &&
    (!saveAsTemplate || templateName.trim() !== "") &&
    (!backfillMode || backfillDate.trim() !== "");

  async function handleStart() {
    if (!canStart) return;
    setStarting(true);
    try {
      const label = templateName.trim() || "Custom Workout";
      if (saveAsTemplate) {
        await saveCustomTemplate(templateName.trim(), templateNameRu.trim() || templateName.trim(), selected);
      }
      const id = await createCustomSession(selected, label, backfillMode ? { date: backfillDate, backfill: true } : undefined);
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
      <h1 className="mb-1 text-xl font-bold">Custom Workout</h1>
      <p className="mb-4 text-sm text-slate-500">Pick any exercises, in any order</p>

      {hasActiveSession && !backfillMode && (
        <p className="mb-4 rounded-2xl bg-amber-950/60 px-4 py-3 text-sm text-amber-200 ring-1 ring-amber-800">
          A workout is already in progress — finish or discard it before starting another.
        </p>
      )}

      <div className="mb-5 rounded-2xl bg-slate-900 p-4">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={backfillMode}
            onChange={(e) => setBackfillMode(e.target.checked)}
            className="h-5 w-5 accent-accent"
          />
          Log a past workout instead
        </label>
        {backfillMode && (
          <div className="mt-3">
            <label htmlFor="backfill-date-custom" className="mb-1 block text-xs font-semibold text-slate-300">
              Date it happened
            </label>
            <input
              id="backfill-date-custom"
              type="date"
              value={backfillDate}
              max={daysAgoIso(0)}
              onChange={(e) => setBackfillDate(e.target.value)}
              className="h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white"
            />
            <p className="mt-2 text-xs text-slate-500">
              Creates a finished entry on that date, then opens the compact editor to fill in what you actually did.
            </p>
          </div>
        )}
      </div>

      {selected.length > 0 && (
        <div className="mb-5">
          <p className="mb-2 text-sm font-semibold text-slate-300">Selected ({selected.length})</p>
          <div className="flex flex-col gap-1.5">
            {selected.map((id, i) => {
              const ex = exerciseById.get(id);
              if (!ex) return null;
              return (
                <div key={id} className="flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2">
                  <div className="flex flex-col">
                    <button
                      onClick={() => moveUp(i)}
                      disabled={i === 0}
                      className="h-5 w-8 text-xs text-slate-400 disabled:opacity-30"
                      aria-label={`Move ${ex.nameEn} up`}
                    >
                      ▲
                    </button>
                    <button
                      onClick={() => moveDown(i)}
                      disabled={i === selected.length - 1}
                      className="h-5 w-8 text-xs text-slate-400 disabled:opacity-30"
                      aria-label={`Move ${ex.nameEn} down`}
                    >
                      ▼
                    </button>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{ex.nameEn}</p>
                    <p className="text-xs text-slate-500">{ex.nameRu}</p>
                  </div>
                  <button
                    onClick={() => removeExercise(id)}
                    className="-m-2 p-2 text-sm text-slate-500"
                    aria-label={`Remove ${ex.nameEn}`}
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mb-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search exercises…"
          className="mb-2 h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white placeholder:text-slate-500"
        />
        <div className="flex flex-wrap gap-1.5">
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
      </div>

      <div className="mb-6 flex flex-col gap-1.5">
        {filtered.length === 0 && <p className="text-sm text-slate-500">No more exercises match.</p>}
        {filtered.map((ex) => (
          <button
            key={ex.id}
            onClick={() => addExercise(ex.id!)}
            className="min-h-[44px] rounded-xl bg-slate-800 px-4 py-2.5 text-left active:bg-slate-700"
          >
            <p className="text-sm font-medium">+ {ex.nameEn}</p>
            <p className="text-xs text-slate-500">
              {ex.nameRu} · {ex.muscleGroup}
            </p>
          </button>
        ))}
      </div>

      <div className="mb-4 rounded-2xl bg-slate-900 p-4">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={saveAsTemplate}
            onChange={(e) => setSaveAsTemplate(e.target.checked)}
            className="h-5 w-5 accent-accent"
          />
          Save as a new template for reuse later
        </label>
        {saveAsTemplate && (
          <div className="mt-3 flex flex-col gap-2">
            <input
              type="text"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="Template name (English)"
              aria-label="Template name in English"
              className="h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white placeholder:text-slate-500"
            />
            <input
              type="text"
              value={templateNameRu}
              onChange={(e) => setTemplateNameRu(e.target.value)}
              placeholder="Название (Russian, optional)"
              aria-label="Template name in Russian"
              className="h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white placeholder:text-slate-500"
            />
          </div>
        )}
      </div>

      <button
        onClick={handleStart}
        disabled={!canStart}
        className="min-h-[52px] w-full rounded-2xl bg-accent text-base font-bold text-white active:bg-accent-light disabled:opacity-40"
      >
        {backfillMode ? "Log Past Workout" : "Start Workout"}
      </button>
    </div>
  );
}
