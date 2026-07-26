import { Routes, Route } from "react-router-dom";
import BottomNav from "./components/BottomNav";
import Home from "./pages/Home";
import ActiveSession from "./pages/ActiveSession";
import History from "./pages/History";
import ExerciseProgress from "./pages/ExerciseProgress";
import BodyLog from "./pages/BodyLog";
import ExportPage from "./pages/ExportPage";
import Volume from "./pages/Volume";
import HamstringProtocol from "./pages/HamstringProtocol";

export default function App() {
  return (
    <div className="min-h-screen pb-24">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/session/:sessionId" element={<ActiveSession />} />
        <Route path="/history" element={<History />} />
        <Route path="/history/:exerciseId" element={<ExerciseProgress />} />
        <Route path="/body-log" element={<BodyLog />} />
        <Route path="/export" element={<ExportPage />} />
        <Route path="/volume" element={<Volume />} />
        <Route path="/hamstring-protocol" element={<HamstringProtocol />} />
      </Routes>
      <BottomNav />
    </div>
  );
}
