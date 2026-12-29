import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export function SignInPage() {
  const navigate = useNavigate();
  const { session, loginGoogle } = useAuth();
  const [googleStep, setGoogleStep] = useState(false);
  const [googleEmail, setGoogleEmail] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) return;
    navigate(session.onboardingCompleted ? "/explore/read" : "/onboarding/a/1", {
      replace: true,
    });
  }, [session, navigate]);

  function finishGoogle(event: FormEvent) {
    event.preventDefault();
    const email = googleEmail.trim().toLowerCase();
    if (!email.includes("@")) {
      setError("Enter the Google account email you want to use.");
      return;
    }
    const next = loginGoogle(email);
    navigate(next.onboardingCompleted ? "/explore/read" : "/onboarding/a/1", {
      replace: true,
    });
  }

  return (
    <div className="auth-page">
      <div className="auth-hero" aria-hidden="true">
        <span className="auth-bubble auth-bubble--a">あ</span>
        <span className="auth-bubble auth-bubble--c">C</span>
        <span className="auth-bubble auth-bubble--lat">A</span>
        <span className="auth-media auth-media--play" />
        <span className="auth-media auth-media--doc" />
      </div>
      <p className="auth-brand">Polyjournal</p>
      <h1 className="auth-title">{googleStep ? "Google account" : "Sign in"}</h1>
      <p className="auth-lede">
        {googleStep
          ? "Enter the Google email for this account. Full Google OAuth can be connected later with app secrets."
          : "Create an account or sign in to personalize your multilingual feed."}
      </p>

      {googleStep ? (
        <form className="auth-form" onSubmit={finishGoogle}>
          <label className="auth-field">
            <span>Google email</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={googleEmail}
              onChange={(e) => setGoogleEmail(e.target.value)}
              placeholder="you@gmail.com"
            />
          </label>
          {error ? <p className="auth-error">{error}</p> : null}
          <button type="submit" className="auth-btn auth-btn--primary">
            Continue
          </button>
          <button type="button" className="auth-switch" onClick={() => setGoogleStep(false)}>
            Back to sign-in options
          </button>
        </form>
      ) : (
        <div className="auth-actions">
          <button
            type="button"
            className="auth-btn auth-btn--primary"
            onClick={() => navigate("/auth/email")}
          >
            Continue with email
          </button>
          <button
            type="button"
            className="auth-btn auth-btn--google"
            onClick={() => {
              setError("");
              setGoogleStep(true);
            }}
          >
            <span className="auth-google-mark" aria-hidden="true">
              G
            </span>
            Continue with Google
          </button>
        </div>
      )}
    </div>
  );
}
