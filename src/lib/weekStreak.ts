import { db } from "../db";

export interface StreakDay {
  date: string; // ISO date
  hasSession: boolean;
  isFuture: boolean;
  isToday: boolean;
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Monday-start day-of-week index: 0 = Monday ... 6 = Sunday. */
function mondayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

/** Purely descriptive — the current week (Monday-Sunday), which days have a finished session. Never gates or blocks anything, same philosophy as the adherence heatmap. */
export async function computeWeekStreak(): Promise<StreakDay[]> {
  const today = new Date();
  const todayIso = isoDate(today);
  const monday = new Date(today);
  monday.setDate(today.getDate() - mondayIndex(today));
  const mondayIso = isoDate(monday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const sundayIso = isoDate(sunday);

  const sessions = await db.sessions
    .where("date")
    .between(mondayIso, sundayIso, true, true)
    .and((s) => Boolean(s.finishedAt))
    .toArray();
  const datesWithSession = new Set(sessions.map((s) => s.date));

  const days: StreakDay[] = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    const iso = isoDate(day);
    days.push({
      date: iso,
      hasSession: datesWithSession.has(iso),
      isFuture: iso > todayIso,
      isToday: iso === todayIso,
    });
  }
  return days;
}
