import { useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, ensureSettings } from "../db";
import { buildClaudeExportText, copyToClipboard } from "../lib/exportText";
import { buildJsonBackup, downloadJsonBackup, restoreFromJsonBackup } from "../lib/backup";
import { recordBackupDone } from "../lib/backupReminder";

export default function ExportPage() {
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const [persistStatus, setPersistStatus] = useState<string | null>(null);
  const [restoreMsg, setRestoreMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const settings = useLiveQuery(() => db.settings.get("app"), []);

  async function toggleFeedbackLoop() {
    await ensureSettings();
    await db.settings.update("app", { feedbackLoopEnabled: !settings?.feedbackLoopEnabled });
  }

  async function handleGenerate(days: number) {
    const t = await buildClaudeExportText(days);
    setText(t);
    setCopied(false);
  }

  async function handleCopy() {
    await copyToClipboard(text);
    setCopied(true);
  }

  async function handleBackup() {
    const json = await buildJsonBackup();
    downloadJsonBackup(json);
    await recordBackupDone();
  }

  async function handleRestoreFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const json = await file.text();
      await restoreFromJsonBackup(json);
      setRestoreMsg("Restored successfully. Reloading…");
      setTimeout(() => window.location.reload(), 1000);
    } catch (err) {
      setRestoreMsg("Restore failed: " + (err as Error).message);
    }
  }

  async function requestPersist() {
    if (!navigator.storage?.persist) {
      setPersistStatus("Not supported in this browser");
      return;
    }
    const already = await navigator.storage.persisted();
    if (already) {
      setPersistStatus("Already persisted ✓");
      return;
    }
    const granted = await navigator.storage.persist();
    setPersistStatus(granted ? "Granted ✓" : "Denied — install to home screen to protect your data");
  }

  return (
    <div className="mx-auto max-w-md px-4 pt-6">
      <h1 className="mb-4 text-xl font-bold">Export & Backup</h1>

      <section className="mb-6">
        <h2 className="mb-2 text-sm font-semibold text-slate-300">Copy summary for Claude</h2>
        <div className="mb-2 flex gap-2">
          {[7, 14, 30].map((d) => (
            <button
              key={d}
              onClick={() => handleGenerate(d)}
              className="min-h-[44px] rounded-full bg-slate-800 px-3 text-xs font-medium active:bg-slate-700"
              aria-label={`Generate export for the last ${d} days`}
            >
              Last {d}d
            </button>
          ))}
        </div>
        {text && (
          <>
            <textarea
              readOnly
              value={text}
              rows={10}
              aria-label="Claude export summary"
              className="mb-2 w-full rounded-xl bg-slate-900 p-3 text-xs text-slate-200"
            />
            <button onClick={handleCopy} className="w-full rounded-xl bg-accent py-3 text-sm font-semibold text-white active:bg-accent-light">
              {copied ? "Copied ✓" : "Copy to clipboard"}
            </button>
          </>
        )}
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-sm font-semibold text-slate-300">Full JSON backup</h2>
        <p className="mb-2 text-xs text-slate-500">
          Browser storage can be evicted, especially on iOS. Download a backup periodically, and install this app to your home screen for
          better protection.
        </p>
        <div className="flex gap-2">
          <button onClick={handleBackup} className="flex-1 rounded-xl bg-slate-800 py-3 text-sm font-semibold active:bg-slate-700">
            Download backup
          </button>
          <button onClick={() => fileInputRef.current?.click()} className="flex-1 rounded-xl bg-slate-800 py-3 text-sm font-semibold active:bg-slate-700">
            Restore backup
          </button>
        </div>
        <input ref={fileInputRef} type="file" accept="application/json" className="hidden" onChange={handleRestoreFile} />
        {restoreMsg && <p className="mt-2 text-xs text-slate-400">{restoreMsg}</p>}
      </section>

      <section className="mb-6">
        <h2 className="mb-2 text-sm font-semibold text-slate-300">Persistent storage</h2>
        <button onClick={requestPersist} className="w-full rounded-xl bg-slate-800 py-3 text-sm font-semibold active:bg-slate-700">
          Request persistent storage
        </button>
        {persistStatus && <p className="mt-2 text-xs text-slate-400">{persistStatus}</p>}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold text-slate-300">Feedback loop</h2>
        <p className="mb-2 text-xs text-slate-500">
          After completing a set, ask how it felt and use that to suggest an easier or harder next set — also extends rest
          after a hard or failed set. Never changes sets you've already logged.
        </p>
        <button
          onClick={toggleFeedbackLoop}
          aria-pressed={Boolean(settings?.feedbackLoopEnabled)}
          className={`min-h-[44px] w-full rounded-xl text-sm font-semibold ${
            settings?.feedbackLoopEnabled ? "bg-accent text-white" : "bg-slate-800 text-slate-300"
          }`}
        >
          {settings?.feedbackLoopEnabled ? "On — tap to turn off" : "Off — tap to turn on"}
        </button>
      </section>
    </div>
  );
}
