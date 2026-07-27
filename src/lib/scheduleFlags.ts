import { db } from "../db";

export interface ScheduleFlag {
  id: string;
  message: string;
  severity: "warning" | "info";
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Monday-start ISO week bounds containing `date`. */
function weekBounds(date: Date): [string, string] {
  const day = (date.getDay() + 6) % 7; // 0 = Monday
  const monday = new Date(date);
  monday.setDate(date.getDate() - day);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return [isoDate(monday), isoDate(sunday)];
}

const FOOTBALL_ROUTINE_KEYS = ["football-pickup", "football-match"];
const HIGH_IMPACT_ROUTINE_KEYS = ["legs", ...FOOTBALL_ROUTINE_KEYS];

export async function getScheduleFlags(now = new Date()): Promise<ScheduleFlag[]> {
  const flags: ScheduleFlag[] = [];

  const [weekStart, weekEnd] = weekBounds(now);
  const weekSessions = await db.sessions.where("date").between(weekStart, weekEnd, true, true).toArray();
  const footballCount = weekSessions.filter((s) => FOOTBALL_ROUTINE_KEYS.includes(s.routineKey)).length;
  if (footballCount >= 2) {
    flags.push({
      id: "two-football",
      message: "Two football sessions this week — consider dropping a lifting day or making it a pump/mobility day.",
      severity: "warning",
    });
  }

  // 48h rule: only surface it while it's still "current" — i.e. the most recent
  // high-impact session happened within the last 2 days and followed the one before it too closely.
  const highImpact = await db.sessions.where("routineKey").anyOf(HIGH_IMPACT_ROUTINE_KEYS).sortBy("date");
  if (highImpact.length >= 2) {
    const latest = highImpact[highImpact.length - 1];
    const prior = highImpact[highImpact.length - 2];
    const latestDate = new Date(latest.date);
    const priorDate = new Date(prior.date);
    const hoursSincePrior = (latestDate.getTime() - priorDate.getTime()) / 36e5;
    const hoursSinceLatest = (now.getTime() - latestDate.getTime()) / 36e5;

    if (hoursSincePrior >= 0 && hoursSincePrior < 48 && hoursSinceLatest < 48) {
      flags.push({
        id: `48h-${latest.id}`,
        message: `Less than 48h between your last two high-impact leg/football sessions (${prior.date} → ${latest.date}).`,
        severity: "warning",
      });
    }
  }

  return flags;
}
