import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import ProgressChart from "../components/ProgressChart";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function BodyLog() {
  const entries = useLiveQuery(() => db.bodyLog.orderBy("date").toArray(), []);
  const [weight, setWeight] = useState("");
  const [date, setDate] = useState(todayIso());

  const chartPoints = (entries ?? []).map((e) => ({ date: e.date, value: e.weightKg }));

  async function addEntry() {
    const w = Number(weight);
    if (!w || w <= 0) return;
    const existing = await db.bodyLog.where("date").equals(date).first();
    if (existing) {
      await db.bodyLog.update(existing.id!, { weightKg: w });
    } else {
      await db.bodyLog.add({ date, weightKg: w });
    }
    setWeight("");
  }

  return (
    <div className="mx-auto max-w-md px-4 pt-6">
      <h1 className="mb-4 text-xl font-bold">Bodyweight</h1>

      <div className="mb-6 flex items-end gap-2">
        <div className="flex-1">
          <label className="mb-1 block text-[10px] text-slate-500">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white"
          />
        </div>
        <div className="flex-1">
          <label className="mb-1 block text-[10px] text-slate-500">Weight (kg)</label>
          <input
            type="number"
            inputMode="decimal"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder="82.0"
            className="h-11 w-full rounded-xl bg-slate-800 px-3 text-sm text-white"
          />
        </div>
        <button onClick={addEntry} className="h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-white active:bg-accent-light">
          Save
        </button>
      </div>

      {chartPoints.length > 0 ? (
        <div className="mb-6 rounded-2xl bg-slate-900 p-4">
          <ProgressChart points={chartPoints} unit="kg" />
        </div>
      ) : (
        <p className="mb-6 text-sm text-slate-500">No bodyweight entries yet.</p>
      )}

      <div className="flex flex-col gap-1.5">
        {entries
          ?.slice()
          .reverse()
          .map((e) => (
            <div key={e.id} className="flex justify-between rounded-xl bg-slate-900 px-4 py-2.5 text-sm">
              <span className="text-slate-500">{e.date}</span>
              <span className="font-medium">{e.weightKg} kg</span>
            </div>
          ))}
      </div>
    </div>
  );
}
