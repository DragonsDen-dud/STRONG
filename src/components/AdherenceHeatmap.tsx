import { useLiveQuery } from "dexie-react-hooks";
import { computeAdherenceGrid } from "../lib/adherence";

const DAY_LABELS = ["Mon", "", "Wed", "", "Fri", "", "Sun"];

function colorForCount(count: number): string {
  if (count <= 0) return "bg-slate-800";
  if (count === 1) return "bg-indigo-900";
  if (count === 2) return "bg-indigo-700";
  return "bg-indigo-500";
}

export default function AdherenceHeatmap({ weeks = 12 }: { weeks?: number }) {
  const grid = useLiveQuery(() => computeAdherenceGrid(weeks), [weeks]);

  if (!grid) return null;

  const totalSessions = grid.flat().reduce((sum, d) => sum + d.count, 0);

  return (
    <div className="rounded-2xl bg-slate-900 p-4">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Adherence — last {weeks} weeks</p>
        <p className="text-xs text-slate-500">{totalSessions} sessions</p>
      </div>

      <div className="overflow-x-auto">
        <div className="flex gap-[3px]" style={{ minWidth: weeks * 14 }}>
          <div className="flex flex-col gap-[3px] pr-1">
            {DAY_LABELS.map((label, i) => (
              <div key={i} className="h-[11px] text-[8px] leading-[11px] text-slate-600">
                {label}
              </div>
            ))}
          </div>
          {grid.map((column, wi) => (
            <div key={wi} className="flex flex-col gap-[3px]">
              {column.map((day) => (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.count} session${day.count === 1 ? "" : "s"}`}
                  aria-label={`${day.date}: ${day.count} session${day.count === 1 ? "" : "s"}`}
                  className={`h-[11px] w-[11px] rounded-sm ${colorForCount(day.count)}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-slate-500">
        <span>Less</span>
        <div className="h-[10px] w-[10px] rounded-sm bg-slate-800" />
        <div className="h-[10px] w-[10px] rounded-sm bg-indigo-900" />
        <div className="h-[10px] w-[10px] rounded-sm bg-indigo-700" />
        <div className="h-[10px] w-[10px] rounded-sm bg-indigo-500" />
        <span>More</span>
      </div>
    </div>
  );
}
