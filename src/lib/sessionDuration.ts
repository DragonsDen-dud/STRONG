import type { Session } from "../db/schema";

/** Raw duration derived from timestamps, in whole minutes. Null while the session is still in progress. */
export function rawDurationMin(session: Pick<Session, "startedAt" | "finishedAt">): number | null {
  if (!session.finishedAt) return null;
  const ms = new Date(session.finishedAt).getTime() - new Date(session.startedAt).getTime();
  return Math.max(0, Math.round(ms / 60000));
}

/** The duration to display everywhere — the explicit override if set, otherwise the raw timestamp-derived value. */
export function effectiveDurationMin(session: Pick<Session, "startedAt" | "finishedAt" | "durationOverrideMin">): number | null {
  if (typeof session.durationOverrideMin === "number") return session.durationOverrideMin;
  return rawDurationMin(session);
}
