import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import type { Routine } from "../db/schema";
import { repeatLastSession, getLastFinishedSessionsByRoutine } from "../lib/session";
import Dashboard from "../components/Dashboard";
import { useSessionStore } from "../store/sessionStore";

export default function Home() {
  const navigate = useNavigate();
  const routines = useLiveQuery(() => db.routines.toArray(), []);
  const lastByRoutine = useLiveQuery(() => getLastFinishedSessionsByRoutine(), []);
  const [starting, setStarting] = useState(false);

  const sessionStatus = useSessionStore((s) => s.sessionStatus);
  const activeSession = useSessionStore((s) => s.session);
  const hasActiveSession = sessionStatus === "active" && activeSession != null;

  async function handleRepeat(routineKey: string) {
    if (starting || hasActiveSession) return;
    setStarting(true);
    try {
      const id = await repeatLastSession(routineKey);
      if (id) navigate(`/session/${id}`);
    } finally {
      setStarting(false);
    }
  }

  function handleBubbleTap(routine: Routine) {
    // Browsing a category never starts a workout — that only happens from the
    // category screen's explicit "Start Workout" button.
    navigate(`/category/${routine.key}`);
  }

  return (
    <div className="mx-auto max-w-md px-4 pt-8">
      <h1 className="mb-1 text-2xl font-bold">Strong Log</h1>
      <p className="mb-4 text-sm text-slate-400">Pick a session to start</p>

      <Dashboard />

      {hasActiveSession && (
        <p className="mb-3 text-sm text-slate-400">
          A workout is already in progress — finish or discard it (use the bar below) before starting another.
        </p>
      )}

      <div className="grid grid-cols-3 gap-3">
        {routines?.map((routine) => (
          <div key={routine.key} className="relative">
            <button
              onClick={() => handleBubbleTap(routine)}
              className={`flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-2xl ${routine.color} text-white shadow-lg active:scale-95 transition-transform`}
            >
              <span className="text-3xl">{routine.emoji}</span>
              <span className="text-xs font-semibold">{routine.nameEn}</span>
            </button>
            {lastByRoutine?.[routine.key] && !hasActiveSession && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleRepeat(routine.key);
                }}
                disabled={starting}
                aria-label={`Repeat last ${routine.nameEn} session`}
                className="absolute bottom-0 right-0 flex h-11 w-11 items-center justify-center disabled:opacity-50"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/40 text-xs text-white backdrop-blur">↻</span>
              </button>
            )}
          </div>
        ))}
      </div>

      <button
        onClick={() => navigate("/custom-workout")}
        className="mt-3 min-h-[52px] w-full rounded-2xl border border-dashed border-slate-700 text-sm font-semibold text-slate-300 active:bg-slate-900"
      >
        + Custom Workout
      </button>
    </div>
  );
}
