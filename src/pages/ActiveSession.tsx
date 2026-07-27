import { useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import LiveSession from "./LiveSession";
import EditSessionView from "./EditSessionView";

/**
 * Thin router-level dispatcher for the /session/:id route. Renders one of two genuinely
 * separate components (Tier K) depending on whether the session is still in progress or
 * already finished — LiveSession and EditSessionView share no rendering logic.
 */
export default function ActiveSession() {
  const { sessionId } = useParams();
  const id = Number(sessionId);

  const session = useLiveQuery(() => db.sessions.get(id), [id]);

  if (!session) {
    return <div className="p-6 text-center text-slate-400">Loading…</div>;
  }

  return session.finishedAt ? <EditSessionView id={id} /> : <LiveSession id={id} />;
}
