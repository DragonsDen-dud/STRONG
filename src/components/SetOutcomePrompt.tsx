import type { SetOutcome } from "../db/schema";

interface Props {
  onPick: (outcome: SetOutcome) => void;
  onSkip: () => void;
}

const OPTIONS: { key: SetOutcome; emoji: string; label: string }[] = [
  { key: "easy", emoji: "😌", label: "Easy" },
  { key: "ok", emoji: "👍", label: "OK" },
  { key: "hard", emoji: "😓", label: "Hard" },
  { key: "failed", emoji: "❌", label: "Failed" },
];

export default function SetOutcomePrompt({ onPick, onSkip }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/60" onClick={onSkip}>
      <div
        className="w-full rounded-t-3xl bg-slate-900 p-5"
        style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-slate-700" />
        <h2 className="mb-4 text-center text-base font-semibold">How did that set feel?</h2>
        <div className="grid grid-cols-4 gap-2">
          {OPTIONS.map((o) => (
            <button
              key={o.key}
              onClick={() => onPick(o.key)}
              className="flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-2xl bg-slate-800 active:bg-slate-700"
              aria-label={o.label}
            >
              <span className="text-2xl">{o.emoji}</span>
              <span className="text-xs font-medium text-slate-300">{o.label}</span>
            </button>
          ))}
        </div>
        <button onClick={onSkip} className="mt-3 min-h-[44px] w-full rounded-xl text-center text-sm text-slate-400">
          Skip
        </button>
      </div>
    </div>
  );
}
