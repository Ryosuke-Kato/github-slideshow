import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { OnboardingVisual } from "./OnboardingVisual";

export function GeneratingPage() {
  const navigate = useNavigate();
  const { completeOnboarding } = useAuth();
  const [progress, setProgress] = useState(8);

  useEffect(() => {
    const started = Date.now();
    const tick = window.setInterval(() => {
      const elapsed = Date.now() - started;
      const next = Math.min(100, Math.round((elapsed / 2200) * 100));
      setProgress(next);
      if (next >= 100) {
        window.clearInterval(tick);
        completeOnboarding();
        navigate("/explore/read", { replace: true });
      }
    }, 80);
    return () => window.clearInterval(tick);
  }, [completeOnboarding, navigate]);

  return (
    <div className="onb-page onb-page--generating">
      <OnboardingVisual variant="generating" />
      <h1 className="onb-title">Generating your feed…</h1>
      <div
        className="onb-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
      >
        <span style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
