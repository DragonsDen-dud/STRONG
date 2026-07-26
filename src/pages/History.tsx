import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import AdherenceHeatmap from "../components/AdherenceHeatmap";

export default function History() {
  const [tab, setTab] = useState<"sessions" | "exercises">("sessions");
  const [search, setSearch] = useState("");
  const [muscleFilter, setMuscleFilter] = useState<string>("all");

  const sessions = useLiveQuery(() => db.sessions.orderBy("date").reverse().limit(60).toArray(), []);
  const exercises = useLiveQuery(
    () => db.exercises.toArray().then((list) => list.sort((a, b) => a.nameEn.localeCompare(b.nameEn))),
    []
  );

  const muscleGroups = Array.from(new Set((exercises ?? []).map((e) => e.muscleGroup))).sort();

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
            <Link
              key={s.id}
              to={`/session/${s.id}`}
              className="flex items-center justify-between rounded-xl bg-slate-900 px-4 py-3 active:bg-slate-800"
            >
              <div>
                <div className="font-medium">{s.routineLabel}</div>
                <div className="text-xs text-slate-500">{s.date}</div>
              </div>
              {!s.finishedAt && <span className="text-xs font-semibold text-amber-400">in progress</span>}
            </Link>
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
    </div>
  );
}
