import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import type { Session } from "../db/schema";
import { discardSession, restartSessionFromHistory, resumeSession } from "../lib/session";
import { effectiveDurationMin } from "../lib/sessionDuration";
import { tagsForExercise } from "../lib/exerciseTags";
import { useSessionStore } from "../store/sessionStore";
import AdherenceHeatmap from "../components/AdherenceHeatmap";
import WeekStreakStrip from "../components/WeekStreakStrip";
import SessionActionsSheet from "../components/SessionActionsSheet";
import AddToCollectionSheet from "../components/AddToCollectionSheet";
import type { Exercise } from "../db/schema";

export default function History() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<"sessions" | "exercises" | "gallery">("sessions");
  const [search, setSearch] = useState("");
  const [muscleFilter, setMuscleFilter] = useState<string>("all");
  const [actionsFor, setActionsFor] = useState<Session | null>(null);
  const [collectionExercise, setCollectionExercise] = useState<Exercise | null>(null);
  const [collectionToast, setCollectionToast] = useState(false);

  const storeSession = useSessionStore((s) => s.session);
  const hasActiveSession = useSessionStore((s) => s.sessionStatus === "active");

  const sessions = useLiveQuery(() => db.sessions.orderBy("date").reverse().limit(60).toArray(), []);
  const exercises = useLiveQuery(
    () => db.exercises.toArray().then((list) => list.sort((a, b) => a.nameEn.localeCompare(b.nameEn))),
    []
  );
  const routines = useLiveQuery(() => db.routines.toArray(), []);

  const muscleGroups = Array.from(new Set((exercises ?? []).map((e) => e.muscleGroup))).sort();

  async function handleContinueOrEdit() {
    if (!actionsFor) return;
    const id = actionsFor.id!;
    setActionsFor(null);
    navigate(`/session/${id}`);
  }

  async function handleResume() {
    if (!actionsFor || hasActiveSession) return;
    const id = actionsFor.id!;
    await resumeSession(id);
    setActionsFor(null);
    navigate(`/session/${id}`);
  }

  async function handleRestart() {
    if (!actionsFor || hasActiveSession) return;
    const id = await restartSessionFromHistory(actionsFor.id!);
    setActionsFor(null);
    if (id) navigate(`/session/${id}`);
  }

  async function handleDelete() {
    if (!actionsFor) return;
    if (!confirm(`Delete this ${actionsFor.routineLabel} session? All sets logged in it will be permanently deleted.`)) return;
    await discardSession(actionsFor.id!);
    setActionsFor(null);
  }

  const filteredExercises = (exercises ?? []).filter((e) => {
    if (muscleFilter !== "all" && e.muscleGroup !== muscleFilter) return false;
    if (search.trim() === "") return true;
    const q = search.trim().toLowerCase().replace(/^#/, "");
    const matchesName = e.nameEn.toLowerCase().includes(q) || e.nameRu.toLowerCase().includes(q);
    const matchesTag = (e.hashtags ?? []).some((t) => t.toLowerCase().includes(q));
    return matchesName || matchesTag;
  });

  const galleryExercises = filteredExercises;

  return (
    <div className="mx-auto max-w-md px-4 pt-6">
      <h1 className="mb-4 text-xl font-bold">History</h1>

      <div className="mb-4 flex gap-2">
        <button
          onClick={() => setTab("sessions")}
          aria-pressed={tab === "sessions"}
          className={`min-h-[44px] rounded-full px-4 text-sm font-medium ${tab === "sessions" ? "bg-accent text-white" : "bg-slate-800 text-slate-400"}`}
        >
          Sessions
        </button>
        <button
          onClick={() => setTab("exercises")}
          aria-pressed={tab === "exercises"}
          className={`min-h-[44px] rounded-full px-4 text-sm font-medium ${tab === "exercises" ? "bg-accent text-white" : "bg-slate-800 text-slate-400"}`}
        >
          Exercises
        </button>
        <button
          onClick={() => setTab("gallery")}
          aria-pressed={tab === "gallery"}
          className={`min-h-[44px] rounded-full px-4 text-sm font-medium ${tab === "gallery" ? "bg-accent text-white" : "bg-slate-800 text-slate-400"}`}
        >
          Gallery
        </button>
      </div>

      {tab === "sessions" && (
        <div className="flex flex-col gap-2">
          <div className="mb-3">
            <WeekStreakStrip />
          </div>
          <div className="mb-1">
            <AdherenceHeatmap />
          </div>
          {sessions?.length === 0 && <p className="text-sm text-slate-500">No sessions yet — start one from Home.</p>}
          {sessions?.map((s) => (
            <button
              key={s.id}
              onClick={() => setActionsFor(s)}
              className="flex w-full items-center justify-between rounded-xl bg-slate-900 px-4 py-3 text-left active:bg-slate-800"
            >
              <div>
                <div className="font-medium">{s.routineLabel}</div>
                <div className="text-xs text-slate-500">
                  {s.date}
                  {effectiveDurationMin(s) != null && ` · ${effectiveDurationMin(s)} min`}
                </div>
              </div>
              {!s.finishedAt && <span className="text-xs font-semibold text-amber-400">in progress</span>}
            </button>
          ))}
        </div>
      )}

      {tab === "exercises" && (
        <div className="flex flex-col gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search exercises…"
            className="h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white placeholder:text-slate-500"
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
          {filteredExercises.length === 0 && <p className="text-sm text-slate-500">No exercises match.</p>}
          {filteredExercises.map((e) => (
            <Link
              key={e.id}
              to={`/history/${e.id}`}
              className="flex items-center justify-between rounded-xl bg-slate-900 px-4 py-3 active:bg-slate-800"
            >
              <div>
                <div className="font-medium">{e.nameEn}</div>
                <div className="text-xs text-slate-500">{e.nameRu}</div>
              </div>
              <span className="text-slate-600">›</span>
            </Link>
          ))}
        </div>
      )}

      {tab === "gallery" && (
        <div className="flex flex-col gap-3">
          <p className="text-xs text-slate-500">
            Every exercise in the database, in one comprehensive reference — including ones already in a default
            workout (tagged below) and gallery-only ones you can add anytime via "+ Add Exercise" mid-session or the
            Custom Workout builder.
          </p>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search the gallery…"
            className="h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white placeholder:text-slate-500"
          />
          {galleryExercises.length === 0 && <p className="text-sm text-slate-500">No exercises match.</p>}
          {galleryExercises.map((e) => {
            const tags = tagsForExercise(routines ?? [], e.id!);
            return (
              <div key={e.id} className="flex items-center gap-1 rounded-xl bg-slate-900 pr-1">
                <Link to={`/history/${e.id}`} className="flex flex-1 items-center justify-between px-4 py-3">
                  <div>
                    <div className="font-medium">{e.nameEn}</div>
                    <div className="text-xs text-slate-500">
                      {e.nameRu} · {e.muscleGroup}
                    </div>
                    {tags.length > 0 ? (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {tags.map((tag) => (
                          <span key={tag} className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-1 text-[10px] italic text-slate-600">Not in any default workout</p>
                    )}
                    {e.belongsToFlow && (
                      <p className="mt-1 text-[10px] text-teal-400">Part of: {e.belongsToFlow}</p>
                    )}
                    {(e.hashtags?.length ?? 0) > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {e.hashtags!.map((tag) => (
                          <span key={tag} className="text-[10px] text-accent-light">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="shrink-0 text-slate-600">›</span>
                </Link>
                <button
                  onClick={() => setCollectionExercise(e)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center text-lg text-slate-400"
                  aria-label={`Add ${e.nameEn} to a collection`}
                >
                  +
                </button>
              </div>
            );
          })}
        </div>
      )}

      {actionsFor && (
        <SessionActionsSheet
          session={actionsFor}
          isLiveSession={storeSession?.sessionId === actionsFor.id}
          hasActiveSession={hasActiveSession}
          onContinue={handleContinueOrEdit}
          onResume={handleResume}
          onRestart={handleRestart}
          onDelete={handleDelete}
          onCancel={() => setActionsFor(null)}
        />
      )}
      {collectionExercise && (
        <AddToCollectionSheet
          exercise={collectionExercise}
          onDone={() => {
            setCollectionExercise(null);
            setCollectionToast(true);
            setTimeout(() => setCollectionToast(false), 2000);
          }}
          onCancel={() => setCollectionExercise(null)}
        />
      )}
      {collectionToast && (
        <div className="fixed inset-x-0 bottom-24 z-50 mx-auto w-fit rounded-full bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-lg">
          Added to collection ✓
        </div>
      )}
    </div>
  );
}
