import { useEffect, useRef, useState } from "react";

interface Props {
  seconds: number;
  onDone: () => void;
}

export default function RestTimer({ seconds, onDone }: Props) {
  const [remaining, setRemaining] = useState(seconds);
  const firedRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    firedRef.current = false;
    setRemaining(seconds);
  }, [seconds]);

  useEffect(() => {
    if (remaining <= 0) {
      if (!firedRef.current) {
        firedRef.current = true;
        onDoneRef.current();
      }
      return;
    }
    const t = setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => clearTimeout(t);
  }, [remaining]);

  if (remaining <= 0) return null;

  const mm = Math.floor(remaining / 60);
  const ss = remaining % 60;

  return (
    <div className="fixed inset-x-0 bottom-24 z-30 mx-auto flex w-fit items-center gap-3 rounded-full bg-slate-900/95 px-5 py-3 shadow-xl ring-1 ring-slate-700">
      <span className="text-lg font-bold tabular-nums">
        {mm}:{ss.toString().padStart(2, "0")}
      </span>
      <span className="text-xs text-slate-400">rest</span>
      <button
        onClick={() => setRemaining((r) => r + 30)}
        className="min-h-[44px] min-w-[44px] rounded-full bg-slate-800 px-2.5 text-xs font-medium"
        aria-label="Add 30 seconds to rest timer"
      >
        +30s
      </button>
      <button
        onClick={() => setRemaining(0)}
        className="min-h-[44px] min-w-[44px] rounded-full bg-slate-800 px-2.5 text-xs font-medium"
        aria-label="Skip rest timer"
      >
        skip
      </button>
    </div>
  );
}
