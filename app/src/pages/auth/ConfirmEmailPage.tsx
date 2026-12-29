import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export function ConfirmEmailPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { confirmSignup } = useAuth();
  const token = params.get("token");
  const missingToken = !token;
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    void (async () => {
      try {
        const session = await confirmSignup(token);
        if (cancelled) return;
        setDone(true);
        navigate(session.onboardingCompleted ? "/explore/read" : "/onboarding/a/1", {
          replace: true,
        });
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Confirmation failed.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, confirmSignup, navigate]);

  const showError = missingToken ? "Missing confirmation token." : error;

  return (
    <div className="auth-page">
      <p className="auth-brand">Polyjournal</p>
      <h1 className="auth-title">{done ? "You’re in" : "Confirming…"}</h1>
      {showError ? (
        <>
          <p className="auth-error">{showError}</p>
          <Link to="/auth/email" className="auth-btn auth-btn--primary">
            Try again
          </Link>
        </>
      ) : (
        <p className="auth-lede">Creating your account and opening onboarding…</p>
      )}
    </div>
  );
}
