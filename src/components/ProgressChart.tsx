import { useState } from "react";

export interface ChartPoint {
  date: string;
  value: number;
}

interface Props {
  points: ChartPoint[];
  unit: string;
}

const WIDTH = 320;
const HEIGHT = 140;
const PAD = 24;

export default function ProgressChart({ points, unit }: Props) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  if (points.length === 0) return null;

  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const coords = points.map((p, i) => {
    const x = points.length === 1 ? WIDTH / 2 : PAD + (i / (points.length - 1)) * (WIDTH - PAD * 2);
    const y = HEIGHT - PAD - ((p.value - min) / range) * (HEIGHT - PAD * 2);
    return { x, y, ...p };
  });

  const path = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const active = activeIdx != null ? coords[activeIdx] : null;

  return (
    <div>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full touch-none"
        onPointerLeave={() => setActiveIdx(null)}
      >
        <line x1={PAD} y1={HEIGHT - PAD} x2={WIDTH - PAD} y2={HEIGHT - PAD} stroke="#334155" strokeWidth={1} />
        <path d={path} fill="none" stroke="#4f46e5" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        {coords.map((c, i) => (
          <circle
            key={i}
            cx={c.x}
            cy={c.y}
            r={i === coords.length - 1 || i === 0 || i === activeIdx ? 4.5 : 3}
            fill={i === activeIdx ? "#818cf8" : "#4f46e5"}
          />
        ))}
        {/* larger invisible hit targets, drawn on top, so touch/click doesn't require pinpoint accuracy on the small marks */}
        {coords.map((c, i) => (
          <circle
            key={`hit-${i}`}
            cx={c.x}
            cy={c.y}
            r={10}
            fill="transparent"
            onPointerDown={() => setActiveIdx(i)}
          >
            <title>
              {c.date}: {c.value}
              {unit}
            </title>
          </circle>
        ))}
        {coords.length > 1 && (
          <>
            <text x={coords[0].x} y={HEIGHT - 6} fontSize="9" fill="#64748b" textAnchor="start">
              {coords[0].date.slice(5)}
            </text>
            <text x={coords[coords.length - 1].x} y={HEIGHT - 6} fontSize="9" fill="#64748b" textAnchor="end">
              {coords[coords.length - 1].date.slice(5)}
            </text>
          </>
        )}
        {coords.length === 1 && (
          <text x={coords[0].x} y={HEIGHT - 6} fontSize="9" fill="#64748b" textAnchor="middle">
            {coords[0].date}
          </text>
        )}
        <text x={coords[coords.length - 1].x} y={coords[coords.length - 1].y - 8} fontSize="10" fill="#e2e8f0" textAnchor="end">
          {coords[coords.length - 1].value}
          {unit}
        </text>
      </svg>
      {active && (
        <div className="mt-1 text-center text-xs text-slate-300">
          {active.date}: {active.value}
          {unit}
        </div>
      )}
    </div>
  );
}
