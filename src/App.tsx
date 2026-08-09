import { Routes, Route } from "react-router-dom";
import BottomNav from "./components/BottomNav";
import WorkoutMiniBar from "./components/WorkoutMiniBar";
import RestTimerWatcher from "./components/RestTimerWatcher";
import Home from "./pages/Home";
import CategoryScreen from "./pages/CategoryScreen";
import CustomWorkoutBuilder from "./pages/CustomWorkoutBuilder";
import ActiveSession from "./pages/ActiveSession";
import History from "./pages/History";
import ExerciseProgress from "./pages/ExerciseProgress";
import BodyLog from "./pages/BodyLog";
import ExportPage from "./pages/ExportPage";
import Volume from "./pages/Volume";
import HamstringProtocol from "./pages/HamstringProtocol";
import Settings from "./pages/Settings";
import { useSessionStore } from "./store/sessionStore";
import { useWakeLock } from "./lib/useWakeLock";

export default function App() {
  const sessionStatus = useSessionStore((s) => s.sessionStatus);
  useWakeLock(sessionStatus === "active");

  return (
    <div className={sessionStatus === "active" ? "min-h-screen pb-40" : "min-h-screen pb-24"}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/category/:routineKey" element={<CategoryScreen />} />
        <Route path="/custom-workout" element={<CustomWorkoutBuilder />} />
        <Route path="/session/:sessionId" element={<ActiveSession />} />
        <Route path="/history" element={<History />} />
        <Route path="/history/:exerciseId" element={<ExerciseProgress />} />
        <Route path="/body-log" element={<BodyLog />} />
        <Route path="/export" element={<ExportPage />} />
        <Route path="/volume" element={<Volume />} />
        <Route path="/hamstring-protocol" element={<HamstringProtocol />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
      <div className="fixed inset-x-0 bottom-0 z-40 flex flex-col">
        <WorkoutMiniBar />
        <BottomNav />
      </div>
      <RestTimerWatcher />
    </div>
  );
}
