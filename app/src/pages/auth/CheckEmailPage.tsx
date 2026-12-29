import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { confirmationPath } from "../../lib/session";

export function CheckEmailPage() {
  const { pendingSignup } = useAuth();

  if (!pendingSignup) {
    return (
      <div className="auth-page">
        <p className="auth-brand">Polyjournal</p>
        <h1 className="auth-title">No pending signup</h1>
        <p className="auth-lede">Start again with your email to receive a confirmation link.</p>
        <Link to="/auth/email" className="auth-btn auth-btn--primary">
          Back to email
        </Link>
      </div>
    );
  }

  const path = confirmationPath(pendingSignup.token);
  const absolute =
    typeof window !== "undefined" ? `${window.location.origin}${path}` : path;

  return (
    <div className="auth-page">
      <p className="auth-brand">Polyjournal</p>
      <h1 className="auth-title">Confirm your email</h1>
      <p className="auth-lede">
        We sent a confirmation link to <strong>{pendingSignup.email}</strong>. Open it to create
        your account, then you’ll set up languages and topics.
      </p>
      <p className="auth-note">
        Email delivery isn’t configured in this environment yet, so use the confirmation link below
        to finish signup.
      </p>
      <Link to={path} className="auth-btn auth-btn--primary">
        Open confirmation link
      </Link>
      <p className="auth-mono">{absolute}</p>
      <Link to="/auth/email" className="auth-switch">
        Use a different email
      </Link>
    </div>
  );
}
