import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { BottomNav } from "./BottomNav";
import { ArticlePage } from "../pages/ArticlePage";
import { FeedPage } from "../pages/FeedPage";
import { FlashcardPage } from "../pages/FlashcardPage";
import { PromoPage } from "../pages/PromoPage";
import { SavedPage } from "../pages/SavedPage";
import { SettingsPage } from "../pages/SettingsPage";
import { VideoPage } from "../pages/VideoPage";
import { WatchPage } from "../pages/WatchPage";

const FEED_PATH = "/explore/read";

export function AppRoutes() {
  const location = useLocation();
  const articleView = location.pathname.startsWith("/read/");
  return (
    <div className={articleView ? "phone phone--article" : "phone"}>
      <div className="phone__glow" aria-hidden="true" />
      <main className={articleView ? "phone__screen phone__screen--article" : "phone__screen"}>
        <Routes>
          <Route path="/" element={<Navigate to={FEED_PATH} replace />} />
          <Route path="/explore" element={<Navigate to={FEED_PATH} replace />} />
          <Route path="/explore/read" element={<FeedPage />} />
          <Route path="/explore/watch" element={<WatchPage />} />
          <Route path="/review" element={<Navigate to="/review/flashcards" replace />} />
          <Route path="/review/flashcards" element={<FlashcardPage />} />
          <Route path="/review/quiz" element={<Navigate to="/review/flashcards" replace />} />
          <Route path="/review/saved" element={<SavedPage />} />
          <Route path="/saved" element={<Navigate to="/review/saved" replace />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/read/:id" element={<ArticlePage />} />
          <Route path="/watch/:id" element={<VideoPage />} />
          <Route path="/promo/:id" element={<PromoPage />} />
          <Route path="*" element={<Navigate to={FEED_PATH} replace />} />
        </Routes>
      </main>
      {articleView ? null : <BottomNav />}
    </div>
  );
}
