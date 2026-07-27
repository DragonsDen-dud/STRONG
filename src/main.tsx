import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import { registerSW } from "virtual:pwa-register";
import App from "./App";
import { seedDatabase } from "./db/seed";
import { ensureMesocycle, ensureHamstringProtocol } from "./db";
import { backfillExerciseMetadata } from "./lib/exerciseMeta";
import { migrateFootballSplit, migrateFocusVariants } from "./lib/migrations";
import { importTierHExercises } from "./lib/tierHExercises";
import { backfillExerciseHashtags } from "./lib/exerciseHashtags";
import { breakDownCompositeFlows } from "./lib/flowBreakdown";
import "./index.css";

registerSW({ immediate: true });

seedDatabase()
  .then(() => backfillExerciseMetadata())
  .then(() => migrateFootballSplit())
  .then(() => migrateFocusVariants())
  .then(() => importTierHExercises())
  .then(() => breakDownCompositeFlows())
  .then(() => backfillExerciseHashtags())
  .catch((err) => console.error("Failed to seed database", err));
ensureMesocycle().catch((err) => console.error("Failed to init mesocycle", err));
ensureHamstringProtocol().catch((err) => console.error("Failed to init hamstring protocol", err));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>
);
