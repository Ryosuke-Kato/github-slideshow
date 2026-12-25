import type { ReactNode } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { BottomNav } from "./BottomNav";
import { useAuth } from "../context/AuthContext";
import { ArticlePage } from "../pages/ArticlePage";
import { CheckEmailPage } from "../pages/auth/CheckEmailPage";
import { ConfirmEmailPage } from "../pages/auth/ConfirmEmailPage";
import { EmailAuthPage } from "../pages/auth/EmailAuthPage";
import { SignInPage } from "../pages/auth/SignInPage";
import { FeedPage } from "../pages/FeedPage";
import { FlashcardPage } from "../pages/FlashcardPage";
import { GeneratingPage } from "../pages/onboarding/GeneratingPage";
import { SetupFirstLanguagePage } from "../pages/onboarding/SetupFirstLanguagePage";
import { SetupLanguagesPage } from "../pages/onboarding/SetupLanguagesPage";
import { SetupTopicsPage } from "../pages/onboarding/SetupTopicsPage";
import { WelcomeA1, WelcomeA2, WelcomeA3 } from "../pages/onboarding/WelcomeSteps";
import { SavedPage } from "../pages/SavedPage";
import { SettingsPage } from "../pages/SettingsPage";
import { VideoPage } from "../pages/VideoPage";
import { WatchPage } from "../pages/WatchPage";

const FEED_PATH = "/explore/read";

function EntryRedirect() {
  const { session } = useAuth();
  if (!session) return <Navigate to="/auth" replace />;
  if (!session.onboardingCompleted) return <Navigate to="/onboarding/a/1" replace />;
  return <Navigate to={FEED_PATH} replace />;
}

function RequireSession({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  if (!session) return <Navigate to="/auth" replace />;
  return children;
}

function RequireOnboardingDone({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  if (!session) return <Navigate to="/auth" replace />;
  if (!session.onboardingCompleted) return <Navigate to="/onboarding/a/1" replace />;
  return children;
}

function RequireOnboardingPending({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  if (!session) return <Navigate to="/auth" replace />;
  if (session.onboardingCompleted) return <Navigate to={FEED_PATH} replace />;
  return children;
}

export function AppRoutes() {
  const location = useLocation();
  const hideNav =
    location.pathname.startsWith("/auth") || location.pathname.startsWith("/onboarding");

  return (
    <div className={hideNav ? "phone phone--immersive" : "phone"}>
      <div className="phone__glow" aria-hidden="true" />
      <main className={hideNav ? "phone__screen phone__screen--immersive" : "phone__screen"}>
        <Routes>
          <Route path="/auth" element={<SignInPage />} />
          <Route path="/auth/email" element={<EmailAuthPage />} />
          <Route path="/auth/check-email" element={<CheckEmailPage />} />
          <Route path="/auth/confirm" element={<ConfirmEmailPage />} />

          <Route
            path="/onboarding/a/1"
            element={
              <RequireOnboardingPending>
                <WelcomeA1 />
              </RequireOnboardingPending>
            }
          />
          <Route
            path="/onboarding/a/2"
            element={
              <RequireOnboardingPending>
                <WelcomeA2 />
              </RequireOnboardingPending>
            }
          />
          <Route
            path="/onboarding/a/3"
            element={
              <RequireOnboardingPending>
                <WelcomeA3 />
              </RequireOnboardingPending>
            }
          />
          <Route
            path="/onboarding/b/languages"
            element={
              <RequireOnboardingPending>
                <SetupLanguagesPage />
              </RequireOnboardingPending>
            }
          />
          <Route
            path="/onboarding/b/first"
            element={
              <RequireOnboardingPending>
                <SetupFirstLanguagePage />
              </RequireOnboardingPending>
            }
          />
          <Route
            path="/onboarding/b/topics"
            element={
              <RequireOnboardingPending>
                <SetupTopicsPage />
              </RequireOnboardingPending>
            }
          />
          <Route
            path="/onboarding/c/generating"
            element={
              <RequireSession>
                <GeneratingPage />
              </RequireSession>
            }
          />

          <Route path="/" element={<EntryRedirect />} />
          <Route path="/explore" element={<EntryRedirect />} />
          <Route
            path="/explore/read"
            element={
              <RequireOnboardingDone>
                <FeedPage />
              </RequireOnboardingDone>
            }
          />
          <Route
            path="/explore/watch"
            element={
              <RequireOnboardingDone>
                <WatchPage />
              </RequireOnboardingDone>
            }
          />
          <Route path="/review" element={<Navigate to="/review/flashcards" replace />} />
          <Route
            path="/review/flashcards"
            element={
              <RequireOnboardingDone>
                <FlashcardPage />
              </RequireOnboardingDone>
            }
          />
          <Route path="/review/quiz" element={<Navigate to="/review/flashcards" replace />} />
          <Route
            path="/review/saved"
            element={
              <RequireOnboardingDone>
                <SavedPage />
              </RequireOnboardingDone>
            }
          />
          <Route path="/saved" element={<Navigate to="/review/saved" replace />} />
          <Route
            path="/settings"
            element={
              <RequireOnboardingDone>
                <SettingsPage />
              </RequireOnboardingDone>
            }
          />
          <Route
            path="/read/:id"
            element={
              <RequireOnboardingDone>
                <ArticlePage />
              </RequireOnboardingDone>
            }
          />
          <Route
            path="/watch/:id"
            element={
              <RequireOnboardingDone>
                <VideoPage />
              </RequireOnboardingDone>
            }
          />
          <Route path="*" element={<EntryRedirect />} />
        </Routes>
      </main>
      {hideNav ? null : <BottomNav />}
    </div>
  );
}
