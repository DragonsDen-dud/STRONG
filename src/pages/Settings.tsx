import { useState } from "react";

interface GuideSection {
  icon: string;
  title: string;
  body: string[];
}

const SECTIONS: GuideSection[] = [
  {
    icon: "🏠",
    title: "Starting a workout",
    body: [
      "Tap a routine bubble on Home (Push, Pull, Legs, Run, Pool, Mobility, and any others you've set up) to open its category screen. Browsing a category never starts anything by itself — you always confirm with an explicit \"Start Workout\" button.",
      "Some routines offer focus variants (checkboxes) so you can combine, say, \"Shoulder warm-up\" with \"Priority lifts\" instead of picking one fixed list.",
      "Don't see what you need? \"+ Custom Workout\" on Home lets you build a one-off session from any exercise in the library.",
      "The little ↻ icon on a routine bubble repeats your last session for that routine instantly — same exercises, ready to log.",
    ],
  },
  {
    icon: "🏋️",
    title: "During a workout",
    body: [
      "Each set has a weight/reps/RIR stepper (or duration/effort for cardio and mobility work), plus a checkmark to mark it done. A mini-bar at the bottom keeps the live session reachable from anywhere in the app, with an elapsed timer.",
      "\"Add Exercise\" mid-session lets you bolt something on — either just for this session or permanently onto the routine, your choice.",
      "\"Swap\" on an exercise lets you sub in a variation (different equipment, similar movement pattern) without losing your place.",
      "Only one workout can be active at a time — starting a second one is blocked until you finish or discard the first (backfilling a past date is the one exception; see below).",
    ],
  },
  {
    icon: "⏱️",
    title: "Rest timers",
    body: [
      "A rest timer starts automatically after you complete a set, with a short rationale (compound lifts rest longer than isolation work). Your screen is kept awake while it runs so it doesn't lock mid-rest.",
    ],
  },
  {
    icon: "🎯",
    title: "Target reps & weight goals",
    body: [
      "Tap the 🎯 Target label on a set to set a rep goal for it — once you log the set, you'll see a completion % against that target.",
      "You can also set a standing weight goal per exercise; it's just a marker for yourself, not enforced anywhere.",
    ],
  },
  {
    icon: "💬",
    title: "Post-set feedback",
    body: [
      "If enabled, a quick \"how did that feel?\" prompt (easy / ok / hard / failed) appears after a set. It nudges the next set's rest length and pre-filled numbers — it's a suggestion, not a rule, and easy to ignore or turn off.",
    ],
  },
  {
    icon: "✅",
    title: "Finishing, editing, and correcting",
    body: [
      "\"Finish\" ends a session. From History you can also Resume it later if you left it mid-workout, Restart it as a fresh session with the same exercises, or open the compact Edit view to correct any number after the fact — weight, reps, sets, even the date.",
      "Session duration can be overridden manually if the auto-tracked timer doesn't reflect what actually happened (forgot to finish, took a phone call, etc).",
      "Deleting a session removes its sets permanently — you'll be asked to confirm first.",
    ],
  },
  {
    icon: "🗓️",
    title: "Backfilling past workouts",
    body: [
      "On any category screen or the Custom Workout builder, toggle \"Log a past workout instead,\" pick the date, and it creates an already-finished entry for that day, then drops you straight into the compact editor to fill in what you actually did.",
      "This is purely for keeping your training record complete and accurate so you can plan off real numbers — it's not a streak or accountability mechanic, and it never interferes with a workout you currently have in progress.",
    ],
  },
  {
    icon: "📚",
    title: "History, organized by week",
    body: [
      "The Sessions tab groups your training into Monday–Sunday blocks instead of one long list. Expand a week to see its sessions plus a muscle-group volume summary for just that week — a quick way to read what a week actually covered before planning the next one.",
      "The streak strip and adherence heatmap above it are informational only — there's no shaming for a light or missed week, just a picture of the pattern.",
    ],
  },
  {
    icon: "📊",
    title: "Weekly volume dashboard",
    body: [
      "Tracks completed working sets per muscle group against target ranges (priority muscles run higher, 16–22 sets/week; everything else 10–14). Color-coded below / in-range / above. Reachable from Home's dashboard card or directly at Volume.",
    ],
  },
  {
    icon: "🔁",
    title: "Mesocycle (6-week block) tracking",
    body: [
      "Home shows what week of your current training block you're in and its phase (ramp / peak / deload), auto-progressing but manually overridable. \"+1 week\" advances it, \"New block\" resets to Week 1 when you start a fresh cycle.",
    ],
  },
  {
    icon: "🦵",
    title: "Hamstring rehab protocol",
    body: [
      "A staged Askling/Aspetar-style rehab progression, for if you're managing a hamstring issue. Each stage only unlocks once you confirm the previous one was pain-free; flagging pain locks progression until you re-confirm.",
    ],
  },
  {
    icon: "🏆",
    title: "Personal records",
    body: ["Beating a previous best on an exercise surfaces a small toast at the moment it happens — no separate page to check."],
  },
  {
    icon: "🔍",
    title: "Exercise gallery, hashtags & collections",
    body: [
      "The Gallery tab in History lists every exercise in the database, including ones not in any of your default routines — searchable by name or #hashtag.",
      "You can group any exercises into your own custom collections (e.g. \"#hamstring\" or a themed circuit) via the + button on a gallery entry.",
    ],
  },
  {
    icon: "⚖️",
    title: "Body log",
    body: ["Tracks body weight, water, sleep, protein, and calories over time — separate from workout sessions, at Body in the bottom nav."],
  },
  {
    icon: "📤",
    title: "Export & backup",
    body: [
      "Export produces a plain-text summary formatted for pasting into a conversation with Claude (or anyone) to discuss your training, plus a full JSON backup of everything in the database.",
      "You'll get a gentle reminder here if it's been a while since your last backup.",
    ],
  },
  {
    icon: "🔒",
    title: "Privacy & data",
    body: [
      "Everything lives locally on this device in the browser's own storage (IndexedDB) — there's no account, no server, and nothing leaves your device unless you explicitly export it. Uninstalling the app or clearing site data will erase it, so back up via Export if that matters to you.",
    ],
  },
];

export default function Settings() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="mx-auto max-w-md px-4 pt-6">
      <h1 className="mb-1 text-xl font-bold">Settings & Guide</h1>
      <p className="mb-4 text-sm text-slate-500">
        Everything the app can do, in plain language. Tap a topic to expand it.
      </p>

      <div className="flex flex-col gap-2">
        {SECTIONS.map((section, i) => {
          const expanded = openIndex === i;
          return (
            <div key={section.title} className="rounded-2xl bg-slate-900">
              <button
                onClick={() => setOpenIndex(expanded ? null : i)}
                className="flex w-full items-center justify-between px-4 py-3 text-left"
                aria-expanded={expanded}
                aria-label={`${expanded ? "Collapse" : "Expand"} ${section.title}`}
              >
                <span className="flex items-center gap-2 text-sm font-semibold text-white">
                  <span className="text-lg leading-none">{section.icon}</span>
                  {section.title}
                </span>
                <span className="text-slate-500">{expanded ? "▾" : "▸"}</span>
              </button>
              {expanded && (
                <div className="flex flex-col gap-2 px-4 pb-4 text-sm leading-relaxed text-slate-300">
                  {section.body.map((p, j) => (
                    <p key={j}>{p}</p>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-6 text-center text-[11px] text-slate-600">Strong Log — built for you, runs entirely on this device.</p>
    </div>
  );
}
