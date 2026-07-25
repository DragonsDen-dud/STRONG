import { useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";

export default function History() {
  const [tab, setTab] = useState<"sessions" | "exercises">("sessions");

  const sessions = useLiveQuery(() => db.sessions.orderBy("date").reverse().limit(60).toArray(), []);
  const exercises = useLiveQuery(
    () => db.exercises.toArray().then((list) => list.sort((a, b) => a.nameEn.localeCompare(b.nameEn))),
    []
  );

  return (
    <div className="mx-auto max-w-md px-4 pt-6">
      <h1 className="mb-4 text-xl font-bold">History</h1>

      <div className="mb-4 flex gap-2">
        <button
          onClick={() => setTab("sessions")}
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === "sessions" ? "bg-accent text-white" : "bg-slate-800 text-slate-400"}`}
        >
          Sessions
        </button>
        <button
          onClick={() => setTab("exercises")}
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === "exercises" ? "bg-accent text-white" : "bg-slate-800 text-slate-400"}`}
        >
          Exercises
        </button>
      </div>

      {tab === "sessions" && (
        <div className="flex flex-col gap-2">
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
        <div className="flex flex-col gap-1.5">
          {exercises?.map((e) => (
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
