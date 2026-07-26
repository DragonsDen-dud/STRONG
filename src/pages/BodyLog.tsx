import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import ProgressChart from "../components/ProgressChart";

const PROTEIN_TARGET: [number, number] = [135, 180];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - (days - 1));
  return d.toISOString().slice(0, 10);
}

export default function BodyLog() {
  const entries = useLiveQuery(() => db.bodyLog.orderBy("date").toArray(), []);
  const [date, setDate] = useState(todayIso());
  const [weight, setWeight] = useState("");
  const [waterL, setWaterL] = useState("");
  const [sleepHours, setSleepHours] = useState("");
  const [proteinG, setProteinG] = useState("");
  const [calories, setCalories] = useState("");
  const [notes, setNotes] = useState("");
  const [trendRange, setTrendRange] = useState<7 | 30>(7);
  const [saved, setSaved] = useState(false);

  const entryForDate = useLiveQuery(() => db.bodyLog.where("date").equals(date).first(), [date]);

  useEffect(() => {
    setWeight(entryForDate?.weightKg?.toString() ?? "");
    setWaterL(entryForDate?.waterL?.toString() ?? "");
    setSleepHours(entryForDate?.sleepHours?.toString() ?? "");
    setProteinG(entryForDate?.proteinG?.toString() ?? "");
    setCalories(entryForDate?.calories?.toString() ?? "");
    setNotes(entryForDate?.notes ?? "");
    setSaved(false);
  }, [entryForDate, date]);

  const trendSince = daysAgoIso(trendRange);
  const chartPoints = (entries ?? [])
    .filter((e) => e.date >= trendSince && e.weightKg != null)
    .map((e) => ({ date: e.date, value: e.weightKg! }));

  const waterAvg7d = (() => {
    const since = daysAgoIso(7);
    const withWater = (entries ?? []).filter((e) => e.date >= since && e.waterL != null);
    if (withWater.length === 0) return null;
    return withWater.reduce((sum, e) => sum + (e.waterL ?? 0), 0) / withWater.length;
  })();

  const proteinNum = Number(proteinG) || 0;
  const proteinPct = Math.min(100, (proteinNum / PROTEIN_TARGET[1]) * 100);
  const proteinStatus = proteinNum === 0 ? "" : proteinNum < PROTEIN_TARGET[0] ? "below target" : proteinNum > PROTEIN_TARGET[1] ? "above target" : "on target";

  async function save() {
    const patch: Record<string, number | string | undefined> = {};
    if (weight.trim() !== "") patch.weightKg = Number(weight);
    if (waterL.trim() !== "") patch.waterL = Number(waterL);
    if (sleepHours.trim() !== "") patch.sleepHours = Number(sleepHours);
    if (proteinG.trim() !== "") patch.proteinG = Number(proteinG);
    if (calories.trim() !== "") patch.calories = Number(calories);
    if (notes.trim() !== "") patch.notes = notes.trim();

    if (Object.keys(patch).length === 0) return;

    if (entryForDate) {
      await db.bodyLog.update(entryForDate.id!, patch);
    } else {
      await db.bodyLog.add({ date, ...patch });
    }
    setSaved(true);
  }

  return (
    <div className="mx-auto max-w-md px-4 pt-6">
      <h1 className="mb-4 text-xl font-bold">Body Log</h1>

      <div className="mb-6 rounded-2xl bg-slate-900 p-4">
        <label htmlFor="bodylog-date" className="mb-1 block text-[10px] text-slate-500">
          Date
        </label>
        <input
          id="bodylog-date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="mb-3 h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white"
        />

        <div className="mb-3 grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="bodylog-weight" className="mb-1 block text-[10px] text-slate-500">
              Weight (kg)
            </label>
            <input
              id="bodylog-weight"
              type="number"
              inputMode="decimal"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="82.0"
              className="h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white"
            />
          </div>
          <div>
            <label htmlFor="bodylog-water" className="mb-1 block text-[10px] text-slate-500">
              Water (L)
            </label>
            <input
              id="bodylog-water"
              type="number"
              inputMode="decimal"
              value={waterL}
              onChange={(e) => setWaterL(e.target.value)}
              placeholder="2.5"
              className="h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white"
            />
          </div>
          <div>
            <label htmlFor="bodylog-sleep" className="mb-1 block text-[10px] text-slate-500">
              Sleep (hours)
            </label>
            <input
              id="bodylog-sleep"
              type="number"
              inputMode="decimal"
              value={sleepHours}
              onChange={(e) => setSleepHours(e.target.value)}
              placeholder="7.5"
              className="h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white"
            />
          </div>
          <div>
            <label htmlFor="bodylog-protein" className="mb-1 block text-[10px] text-slate-500">
              Protein (g)
            </label>
            <input
              id="bodylog-protein"
              type="number"
              inputMode="decimal"
              value={proteinG}
              onChange={(e) => setProteinG(e.target.value)}
              placeholder="160"
              className="h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white"
            />
          </div>
        </div>

        {proteinNum > 0 && (
          <div className="mb-3">
            <div className="mb-0.5 flex justify-between text-[11px] text-slate-400">
              <span>Protein target {PROTEIN_TARGET[0]}-{PROTEIN_TARGET[1]}g</span>
              <span>{proteinStatus}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full rounded-full ${proteinNum < PROTEIN_TARGET[0] ? "bg-amber-500" : proteinNum > PROTEIN_TARGET[1] ? "bg-rose-500" : "bg-emerald-500"}`}
                style={{ width: `${proteinPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="mb-3">
          <label htmlFor="bodylog-calories" className="mb-1 block text-[10px] text-slate-500">
            Calories (optional)
          </label>
          <input
            id="bodylog-calories"
            type="number"
            inputMode="decimal"
            value={calories}
            onChange={(e) => setCalories(e.target.value)}
            placeholder="2900"
            className="h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white"
          />
          <p className="mt-1 text-[11px] text-slate-500">Target: a small surplus, roughly 2950-3350 kcal (~+250-350 over maintenance)</p>
        </div>

        <div className="mb-3">
          <label htmlFor="bodylog-notes" className="mb-1 block text-[10px] text-slate-500">
            Notes
          </label>
          <textarea
            id="bodylog-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Optional notes…"
            className="w-full rounded-xl bg-slate-800 px-3 py-2 text-sm text-white"
          />
        </div>

        <button onClick={save} className="w-full rounded-xl bg-accent py-3 text-sm font-semibold text-white active:bg-accent-light">
          {saved ? "Saved ✓" : "Save"}
        </button>
      </div>

      {waterAvg7d != null && <p className="mb-4 text-sm text-slate-400">7-day average water intake: {waterAvg7d.toFixed(1)} L/day</p>}

      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-300">Bodyweight trend</h2>
        <div className="flex gap-1.5">
          {([7, 30] as const).map((r) => (
            <button
              key={r}
              onClick={() => setTrendRange(r)}
              aria-pressed={trendRange === r}
              aria-label={`Show last ${r} days`}
              className={`min-h-[44px] rounded-full px-3 text-xs font-medium ${trendRange === r ? "bg-accent text-white" : "bg-slate-800 text-slate-400"}`}
            >
              {r}d
            </button>
          ))}
        </div>
      </div>

      {chartPoints.length > 0 ? (
        <div className="mb-6 rounded-2xl bg-slate-900 p-4">
          <ProgressChart points={chartPoints} unit="kg" />
        </div>
      ) : (
        <p className="mb-6 text-sm text-slate-500">No bodyweight entries in this range.</p>
      )}

      <div className="flex flex-col gap-1.5">
        {entries
          ?.slice()
          .reverse()
          .map((e) => (
            <div key={e.id} className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">{e.date}</span>
                <span className="font-medium">{e.weightKg != null ? `${e.weightKg} kg` : "-"}</span>
              </div>
              {(e.waterL != null || e.sleepHours != null || e.proteinG != null || e.calories != null) && (
                <div className="mt-0.5 text-xs text-slate-500">
                  {[
                    e.waterL != null ? `${e.waterL}L water` : null,
                    e.sleepHours != null ? `${e.sleepHours}h sleep` : null,
                    e.proteinG != null ? `${e.proteinG}g protein` : null,
                    e.calories != null ? `${e.calories}kcal` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              )}
              {e.notes && <div className="mt-0.5 text-xs italic text-slate-500">{e.notes}</div>}
            </div>
          ))}
      </div>
    </div>
  );
}
