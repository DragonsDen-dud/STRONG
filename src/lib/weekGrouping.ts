import type { Session } from "../db/schema";

export interface WeekGroup {
  /** ISO Monday of this week */
  weekStart: string;
  /** ISO Sunday of this week */
  weekEnd: string;
  sessions: Session[];
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Monday-start day-of-week index: 0 = Monday ... 6 = Sunday. */
function mondayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

export function mondayOf(dateIso: string): string {
  const d = new Date(`${dateIso}T00:00:00`);
  d.setDate(d.getDate() - mondayIndex(d));
  return isoDate(d);
}

export function sundayOf(mondayIso: string): string {
  const d = new Date(`${mondayIso}T00:00:00`);
  d.setDate(d.getDate() + 6);
  return isoDate(d);
}

/**
 * Groups sessions into Monday-Sunday week blocks, newest week first, each week's sessions
 * newest-first within it. This is History's structural backbone (Home page rambling request):
 * "broken down into weeks... consecutive sessions... blocks" instead of one flat date list.
 */
export function groupSessionsByWeek(sessions: Session[]): WeekGroup[] {
  const byWeekStart = new Map<string, Session[]>();
  for (const s of sessions) {
    const weekStart = mondayOf(s.date);
    const arr = byWeekStart.get(weekStart) ?? [];
    arr.push(s);
    byWeekStart.set(weekStart, arr);
  }

  const groups: WeekGroup[] = Array.from(byWeekStart.entries()).map(([weekStart, sess]) => ({
    weekStart,
    weekEnd: sundayOf(weekStart),
    sessions: sess.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
  }));

  groups.sort((a, b) => (a.weekStart < b.weekStart ? 1 : a.weekStart > b.weekStart ? -1 : 0));
  return groups;
}

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function shortLabel(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${MONTH_LABELS[m - 1]} ${d}`;
}

/** "This week" / "Last week" / a "Jul 21 – Jul 27" range, relative to today. */
export function weekRangeLabel(weekStart: string, weekEnd: string): string {
  const today = isoDate(new Date());
  const thisWeekStart = mondayOf(today);
  if (weekStart === thisWeekStart) return "This week";
  const lastWeekStart = daysBeforeIso(thisWeekStart, 7);
  if (weekStart === lastWeekStart) return "Last week";
  return `${shortLabel(weekStart)} – ${shortLabel(weekEnd)}`;
}

function daysBeforeIso(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() - days);
  return isoDate(d);
}
