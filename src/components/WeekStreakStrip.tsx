import { useLiveQuery } from "dexie-react-hooks";
import { computeWeekStreak } from "../lib/weekStreak";

const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

/** Simple original checkmark glyph — not any brand's icon. */
function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Simple original "get moving" arrow glyph for the not-yet-done state — deliberately not a swoosh shape. */
function GoArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        d="M6 18L18 6M18 6H10M18 6V14"
        stroke="currentColor"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Purely descriptive/motivational weekly strip — never gates or blocks anything, same
 * "no streak-shaming" philosophy as the adherence heatmap.
 */
export default function WeekStreakStrip() {
  const days = useLiveQuery(() => computeWeekStreak(), []);
  if (!days) return null;

  return (
    <div className="rounded-2xl bg-slate-900 p-4">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">This week</p>
      <div className="flex justify-between gap-1">
        {days.map((day, i) => (
          <div key={day.date} className="flex flex-col items-center gap-1">
            <span className="text-[10px] text-slate-500">{DAY_LETTERS[i]}</span>
            {day.hasSession ? (
              <div
                className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-white"
                title={`${day.date}: workout done`}
                aria-label={`${day.date}: workout done`}
              >
                <CheckIcon />
              </div>
            ) : day.isFuture ? (
              <div
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-slate-600"
                title={`${day.date}: upcoming`}
                aria-label={`${day.date}: upcoming`}
              />
            ) : (
              <div
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-dashed border-slate-600 text-slate-500"
                title={`${day.date}: no workout yet`}
                aria-label={`${day.date}: no workout yet`}
              >
                <GoArrowIcon />
              </div>
            )}
            {!day.hasSession && !day.isFuture && (
              <span className="text-center text-[7px] font-bold leading-tight tracking-wide text-slate-500">JUST DO IT</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
