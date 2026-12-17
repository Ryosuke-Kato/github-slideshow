import { Navigate, Route, Routes } from "react-router-dom";
import { BottomNav } from "./components/BottomNav";
import { AppProvider } from "./context/AppContext";
import { ArticlePage } from "./pages/ArticlePage";
import { FeedPage } from "./pages/FeedPage";
import { QuizPage } from "./pages/QuizPage";
import { SavedPage } from "./pages/SavedPage";
import { SettingsPage } from "./pages/SettingsPage";
import { VideoPage } from "./pages/VideoPage";
import { WatchPage } from "./pages/WatchPage";

export default function App() {
  return (
    <AppProvider>
      <div className="shell">
        <div className="phone">
          <div className="phone__glow" aria-hidden="true" />
          <main className="phone__screen">
            <Routes>
              <Route path="/" element={<Navigate to="/explore/read" replace />} />
              <Route path="/explore" element={<Navigate to="/explore/read" replace />} />
              <Route path="/explore/read" element={<FeedPage />} />
              <Route path="/explore/watch" element={<WatchPage />} />
              <Route path="/review" element={<Navigate to="/review/saved" replace />} />
              <Route path="/review/quiz" element={<QuizPage />} />
              <Route path="/review/saved" element={<SavedPage />} />
              <Route path="/saved" element={<Navigate to="/review/saved" replace />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/read/:id" element={<ArticlePage />} />
              <Route path="/watch/:id" element={<VideoPage />} />
              <Route path="*" element={<Navigate to="/explore/read" replace />} />
            </Routes>
          </main>
          <BottomNav />
        </div>
      </div>
    </AppProvider>
  );
}
