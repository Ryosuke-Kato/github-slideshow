import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export function EmailAuthPage() {
  const navigate = useNavigate();
  const { beginEmailSignup, loginEmail } = useAuth();
  const [mode, setMode] = useState<"create" | "signin">("create");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "create") {
        await beginEmailSignup(email, password);
        navigate("/auth/check-email", { replace: true });
      } else {
        const session = await loginEmail(email, password);
        navigate(session.onboardingCompleted ? "/explore/read" : "/onboarding/a/1", {
          replace: true,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <Link to="/auth" className="auth-back">
        ← Back
      </Link>
      <p className="auth-brand">Polyjournal</p>
      <h1 className="auth-title">{mode === "create" ? "Create account" : "Sign in"}</h1>
      <p className="auth-lede">
        {mode === "create"
          ? "Enter your email and password. We’ll send a confirmation link to finish creating your account."
          : "Welcome back — sign in with the email you confirmed."}
      </p>

      <form className="auth-form" onSubmit={onSubmit}>
        <label className="auth-field">
          <span>Email</span>
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </label>
        <label className="auth-field">
          <span>Password</span>
          <input
            type="password"
            autoComplete={mode === "create" ? "new-password" : "current-password"}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
          />
        </label>
        {error ? <p className="auth-error">{error}</p> : null}
        <button type="submit" className="auth-btn auth-btn--primary" disabled={busy}>
          {busy ? "Please wait…" : mode === "create" ? "Send confirmation" : "Sign in"}
        </button>
      </form>

      <button
        type="button"
        className="auth-switch"
        onClick={() => {
          setMode((m) => (m === "create" ? "signin" : "create"));
          setError("");
        }}
      >
        {mode === "create" ? "Already have an account? Sign in" : "Need an account? Create one"}
      </button>
    </div>
  );
}
