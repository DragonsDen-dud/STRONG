import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { computeWeeklyVolume } from "../lib/volume";

const STATUS_LABEL: Record<string, string> = {
  below: "Below target",
  "in-range": "On target",
  above: "Above target",
};

const STATUS_COLOR: Record<string, string> = {
  below: "bg-amber-500",
  "in-range": "bg-emerald-500",
  above: "bg-rose-500",
};

const STATUS_TEXT_COLOR: Record<string, string> = {
  below: "text-amber-400",
  "in-range": "text-emerald-400",
  above: "text-rose-400",
};

export default function Volume() {
  const results = useLiveQuery(() => computeWeeklyVolume(), []);

  return (
    <div className="mx-auto max-w-md px-4 pt-6">
      <Link to="/" className="-m-2 mb-1 inline-block p-2 text-sm text-slate-400">
        ‹ Back
      </Link>
      <h1 className="mb-1 text-xl font-bold">Weekly Volume</h1>
      <p className="mb-4 text-sm text-slate-500">Hard strength sets per muscle group, last 7 days</p>

      <div className="flex flex-col gap-3">
        {results?.map((r) => {
          const pct = Math.min(100, (r.sets / r.group.max) * 100);
          return (
            <div key={r.group.key} className="rounded-2xl bg-slate-900 p-4">
              <div className="mb-1 flex items-center justify-between">
                <div>
                  <span className="font-medium">{r.group.label}</span>
                  <span className="ml-1.5 text-xs text-slate-500">{r.group.labelRu}</span>
                  {r.group.priority && <span className="ml-1.5 rounded bg-accent/20 px-1.5 py-0.5 text-[10px] text-accent-light">priority</span>}
                </div>
                <span className={`text-xs font-semibold ${STATUS_TEXT_COLOR[r.status]}`}>{STATUS_LABEL[r.status]}</span>
              </div>
              <div className="mb-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div className={`h-full rounded-full ${STATUS_COLOR[r.status]}`} style={{ width: `${pct}%` }} />
              </div>
              <p className="text-xs text-slate-500">
                {r.sets} sets logged — target {r.group.min}-{r.group.max}/week
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
