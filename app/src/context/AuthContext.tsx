import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  clearSession,
  confirmEmailSignup,
  loadPendingSignup,
  loadSession,
  markOnboardingComplete,
  persistOnboardingFlag,
  saveSession,
  signInWithEmail,
  signInWithGoogle,
  startEmailSignup,
  type AppSession,
  type PendingEmailSignup,
} from "../lib/session";

interface AuthContextValue {
  session: AppSession | null;
  pendingSignup: PendingEmailSignup | null;
  refreshPending: () => void;
  beginEmailSignup: (email: string, password: string) => Promise<PendingEmailSignup>;
  confirmSignup: (token: string) => Promise<AppSession>;
  loginEmail: (email: string, password: string) => Promise<AppSession>;
  loginGoogle: (emailHint?: string) => AppSession;
  completeOnboarding: () => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AppSession | null>(() => loadSession());
  const [pendingSignup, setPendingSignup] = useState<PendingEmailSignup | null>(() =>
    loadPendingSignup(),
  );

  const refreshPending = useCallback(() => {
    setPendingSignup(loadPendingSignup());
  }, []);

  const beginEmailSignup = useCallback(async (email: string, password: string) => {
    const pending = await startEmailSignup(email, password);
    setPendingSignup(pending);
    return pending;
  }, []);

  const confirmSignup = useCallback(async (token: string) => {
    const next = await confirmEmailSignup(token);
    setPendingSignup(null);
    setSession(next);
    return next;
  }, []);

  const loginEmail = useCallback(async (email: string, password: string) => {
    const next = await signInWithEmail(email, password);
    setSession(next);
    return next;
  }, []);

  const loginGoogle = useCallback((emailHint?: string) => {
    const next = signInWithGoogle(emailHint);
    setSession(next);
    return next;
  }, []);

  const completeOnboarding = useCallback(() => {
    setSession((current) => {
      if (!current) return current;
      persistOnboardingFlag(current.userId, true);
      const next = markOnboardingComplete(current);
      saveSession(next);
      return next;
    });
  }, []);

  const signOut = useCallback(() => {
    clearSession();
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      pendingSignup,
      refreshPending,
      beginEmailSignup,
      confirmSignup,
      loginEmail,
      loginGoogle,
      completeOnboarding,
      signOut,
    }),
    [
      session,
      pendingSignup,
      refreshPending,
      beginEmailSignup,
      confirmSignup,
      loginEmail,
      loginGoogle,
      completeOnboarding,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
