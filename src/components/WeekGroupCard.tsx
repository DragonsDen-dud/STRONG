import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import type { Session } from "../db/schema";
import type { WeekGroup } from "../lib/weekGrouping";
import { weekRangeLabel } from "../lib/weekGrouping";
import { effectiveDurationMin } from "../lib/sessionDuration";
import { computeVolumeForRange } from "../lib/volume";

interface Props {
  group: WeekGroup;
  defaultExpanded: boolean;
  onSelectSession: (session: Session) => void;
}

/** One Monday-Sunday block in History's Sessions tab — a session list plus a per-week muscle-group volume summary, so a past week can actually be read at a glance before planning the next one. */
export default function WeekGroupCard({ group, defaultExpanded, onSelectSession }: Props) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const volume = useLiveQuery(
    () => (expanded ? computeVolumeForRange(group.weekStart, group.weekEnd) : undefined),
    [expanded, group.weekStart, group.weekEnd]
  );

  const finishedCount = group.sessions.filter((s) => Boolean(s.finishedAt)).length;
  const inProgressCount = group.sessions.length - finishedCount;
  const label = weekRangeLabel(group.weekStart, group.weekEnd);
  const isNamedWeek = label === "This week" || label === "Last week";

  return (
    <div className="rounded-2xl bg-slate-900">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between px-4 py-3 text-left"
        aria-expanded={expanded}
        aria-label={`${expanded ? "Collapse" : "Expand"} ${label}`}
      >
        <div>
          <p className="text-sm font-semibold text-white">
            {label}
            {!isNamedWeek && <span className="ml-1.5 font-normal text-slate-500">{group.weekStart.slice(0, 4)}</span>}
          </p>
          <p className="text-xs text-slate-500">
            {finishedCount} session{finishedCount === 1 ? "" : "s"}
            {inProgressCount > 0 && ` · ${inProgressCount} in progress`}
          </p>
        </div>
        <span className="text-slate-500">{expanded ? "▾" : "▸"}</span>
      </button>

      {expanded && (
        <div className="flex flex-col gap-2 px-3 pb-3">
          {volume && volume.some((v) => v.sets > 0) && (
            <div className="mb-1 rounded-xl bg-slate-800/60 px-3 py-2">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Week volume (working sets)</p>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {volume
                  .filter((v) => v.sets > 0)
                  .map((v) => (
                    <span
                      key={v.group.key}
                      className={`text-xs ${
                        v.status === "below" ? "text-amber-400" : v.status === "above" ? "text-rose-400" : "text-emerald-400"
                      }`}
                    >
                      {v.group.label} {v.sets}
                      <span className="text-slate-600">
                        /{v.group.min}-{v.group.max}
                      </span>
                    </span>
                  ))}
              </div>
            </div>
          )}

          {group.sessions.map((s) => (
            <button
              key={s.id}
              onClick={() => onSelectSession(s)}
              className="flex w-full items-center justify-between rounded-xl bg-slate-800 px-4 py-2.5 text-left active:bg-slate-700"
            >
              <div>
                <div className="text-sm font-medium">{s.routineLabel}</div>
                <div className="text-xs text-slate-500">
                  {s.date}
                  {effectiveDurationMin(s) != null && ` · ${effectiveDurationMin(s)} min`}
                </div>
              </div>
              {!s.finishedAt && <span className="text-xs font-semibold text-amber-400">in progress</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
