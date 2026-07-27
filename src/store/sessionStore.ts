import { create } from "zustand";
import { persist, createJSONStorage, type StateStorage } from "zustand/middleware";
import { db } from "../db";
import type { SetOutcome } from "../lib/restRationale";

export interface RestTimerState {
  startedAt: number; // epoch ms
  durationSec: number;
  exerciseId: number;
  exerciseLabel: string;
  /** the feedback-loop outcome (Tier G) that produced this rest, if any — drives the rationale caption */
  lastOutcome?: SetOutcome;
}

export interface ActiveWorkoutSession {
  sessionId: number;
  routineLabel: string;
  startedAt: number; // epoch ms
}

interface SessionStoreState {
  sessionStatus: "idle" | "active";
  session: ActiveWorkoutSession | null;
  restTimer: RestTimerState | null;
  _hasHydrated: boolean;
  startSession: (sessionId: number, routineLabel: string) => void;
  finishSession: () => void;
  discardSession: () => void;
  startRest: (exerciseId: number, exerciseLabel: string, durationSec: number, lastOutcome?: SetOutcome) => void;
  adjustRest: (deltaSec: number) => void;
  clearRest: () => void;
  setHasHydrated: (value: boolean) => void;
}

/** Backs Zustand's persist middleware with the same Dexie database the rest of the app uses. */
const dexieStorage: StateStorage = {
  getItem: async (name) => {
    const row = await db.kv.get(name);
    return row?.value ?? null;
  },
  setItem: async (name, value) => {
    await db.kv.put({ key: name, value });
  },
  removeItem: async (name) => {
    await db.kv.delete(name);
  },
};

export const useSessionStore = create<SessionStoreState>()(
  persist(
    (set) => ({
      sessionStatus: "idle",
      session: null,
      restTimer: null,
      _hasHydrated: false,

      startSession: (sessionId, routineLabel) =>
        set({
          sessionStatus: "active",
          session: { sessionId, routineLabel, startedAt: Date.now() },
          restTimer: null,
        }),

      finishSession: () => set({ sessionStatus: "idle", session: null, restTimer: null }),

      discardSession: () => set({ sessionStatus: "idle", session: null, restTimer: null }),

      startRest: (exerciseId, exerciseLabel, durationSec, lastOutcome) =>
        set({ restTimer: { startedAt: Date.now(), durationSec, exerciseId, exerciseLabel, lastOutcome } }),

      adjustRest: (deltaSec) =>
        set((state) =>
          state.restTimer ? { restTimer: { ...state.restTimer, durationSec: state.restTimer.durationSec + deltaSec } } : {}
        ),

      clearRest: () => set({ restTimer: null }),

      setHasHydrated: (value) => set({ _hasHydrated: value }),
    }),
    {
      name: "stronglog-session",
      storage: createJSONStorage(() => dexieStorage),
      partialize: (s) => ({ sessionStatus: s.sessionStatus, session: s.session, restTimer: s.restTimer }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
