import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import type { Session } from "../db/schema";
import { discardSession, restartSessionFromHistory, resumeSession } from "../lib/session";
import { useSessionStore } from "../store/sessionStore";
import AdherenceHeatmap from "../components/AdherenceHeatmap";
import SessionActionsSheet from "../components/SessionActionsSheet";

export default function History() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<"sessions" | "exercises">("sessions");
  const [search, setSearch] = useState("");
  const [muscleFilter, setMuscleFilter] = useState<string>("all");
  const [actionsFor, setActionsFor] = useState<Session | null>(null);

  const storeSession = useSessionStore((s) => s.session);
  const hasActiveSession = useSessionStore((s) => s.sessionStatus === "active");

  const sessions = useLiveQuery(() => db.sessions.orderBy("date").reverse().limit(60).toArray(), []);
  const exercises = useLiveQuery(
    () => db.exercises.toArray().then((list) => list.sort((a, b) => a.nameEn.localeCompare(b.nameEn))),
    []
  );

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
    const q = search.trim().toLowerCase();
    return e.nameEn.toLowerCase().includes(q) || e.nameRu.toLowerCase().includes(q);
  });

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
      </div>

      {tab === "sessions" && (
        <div className="flex flex-col gap-2">
          <div className="mb-1">
            <AdherenceHeatmap />
          </div>
          {sessions?.length === 0 && <p className="text-sm text-slate-500">No sessions yet — start one from Home.</p>}
          {sessions?.map((s) => (
            <div key={s.id} className="flex items-center gap-1 rounded-xl bg-slate-900 pr-1 active:bg-slate-800">
              <Link to={`/session/${s.id}`} className="flex flex-1 items-center justify-between px-4 py-3">
                <div>
                  <div className="font-medium">{s.routineLabel}</div>
                  <div className="text-xs text-slate-500">{s.date}</div>
                </div>
                {!s.finishedAt && <span className="text-xs font-semibold text-amber-400">in progress</span>}
              </Link>
              <button
                onClick={() => setActionsFor(s)}
                className="flex h-11 w-11 shrink-0 items-center justify-center text-lg text-slate-400"
                aria-label={`More actions for ${s.routineLabel} on ${s.date}`}
              >
                ⋯
              </button>
            </div>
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
    </div>
  );
}
