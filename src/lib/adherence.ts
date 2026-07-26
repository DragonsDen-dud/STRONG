import { db } from "../db";

export interface DayCount {
  date: string; // ISO date
  count: number;
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Monday-start day-of-week index: 0 = Monday ... 6 = Sunday. */
function mondayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

/**
 * Returns a Monday-start grid of session counts per day covering the last `weeks` weeks
 * (including the current, possibly-partial week), oldest first. Each column is one week.
 */
export async function computeAdherenceGrid(weeks = 12): Promise<DayCount[][]> {
  const today = new Date();
  const currentWeekMonday = new Date(today);
  currentWeekMonday.setDate(today.getDate() - mondayIndex(today));

  const gridStart = new Date(currentWeekMonday);
  gridStart.setDate(gridStart.getDate() - (weeks - 1) * 7);

  const startIso = isoDate(gridStart);
  const sessions = await db.sessions.where("date").aboveOrEqual(startIso).toArray();

  const countByDate = new Map<string, number>();
  for (const s of sessions) {
    countByDate.set(s.date, (countByDate.get(s.date) ?? 0) + 1);
  }

  const grid: DayCount[][] = [];
  for (let w = 0; w < weeks; w++) {
    const column: DayCount[] = [];
    for (let d = 0; d < 7; d++) {
      const day = new Date(gridStart);
      day.setDate(gridStart.getDate() + w * 7 + d);
      const iso = isoDate(day);
      column.push({ date: iso, count: countByDate.get(iso) ?? 0 });
    }
    grid.push(column);
  }

  return grid;
}
