export type AuthProvider = "email" | "google";

export interface AppSession {
  userId: string;
  email: string;
  provider: AuthProvider;
  createdAt: string;
  onboardingCompleted: boolean;
}

export interface PendingEmailSignup {
  email: string;
  /** SHA-256 hex of salt:password — never store raw passwords. */
  passwordHash: string;
  salt: string;
  token: string;
  createdAt: string;
}

const SESSION_KEY = "currents.session.v1";
const PENDING_KEY = "currents.pendingSignup.v1";
const ACCOUNTS_KEY = "currents.accounts.v1";

type StoredAccount = {
  userId: string;
  email: string;
  provider: AuthProvider;
  passwordHash?: string;
  salt?: string;
  createdAt: string;
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function loadSession(): AppSession | null {
  const session = readJson<AppSession | null>(SESSION_KEY, null);
  if (!session?.userId || !session.email) return null;
  return session;
}

export function saveSession(session: AppSession): void {
  writeJson(SESSION_KEY, session);
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function markOnboardingComplete(session: AppSession): AppSession {
  const next = { ...session, onboardingCompleted: true };
  saveSession(next);
  return next;
}

export function loadPendingSignup(): PendingEmailSignup | null {
  return readJson<PendingEmailSignup | null>(PENDING_KEY, null);
}

export function clearPendingSignup(): void {
  localStorage.removeItem(PENDING_KEY);
}

function loadAccounts(): StoredAccount[] {
  return readJson<StoredAccount[]>(ACCOUNTS_KEY, []);
}

function saveAccounts(accounts: StoredAccount[]): void {
  writeJson(ACCOUNTS_KEY, accounts);
}

function randomToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function randomSalt(): string {
  return randomToken().slice(0, 16);
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function startEmailSignup(email: string, password: string): Promise<PendingEmailSignup> {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !normalized.includes("@")) {
    throw new Error("Enter a valid email address.");
  }
  if (password.length < 8) {
    throw new Error("Password must be at least 8 characters.");
  }
  const existing = loadAccounts().find((a) => a.email === normalized && a.provider === "email");
  if (existing) {
    throw new Error("An account with this email already exists. Sign in instead.");
  }
  const salt = randomSalt();
  const passwordHash = await hashPassword(password, salt);
  const pending: PendingEmailSignup = {
    email: normalized,
    passwordHash,
    salt,
    token: randomToken(),
    createdAt: new Date().toISOString(),
  };
  writeJson(PENDING_KEY, pending);
  return pending;
}

const confirmInflight = new Map<string, Promise<AppSession>>();

export function confirmEmailSignup(token: string): Promise<AppSession> {
  const pending = confirmInflight.get(token);
  if (pending) return pending;
  const run = confirmEmailSignupOnce(token).finally(() => {
    confirmInflight.delete(token);
  });
  confirmInflight.set(token, run);
  return run;
}

async function confirmEmailSignupOnce(token: string): Promise<AppSession> {
  const userId = `email-${token.slice(0, 12)}`;
  const onboarded = readJson<Record<string, boolean>>("currents.onboarding.v1", {});

  // Idempotent: React StrictMode (and double-clicks) may confirm twice.
  const byUserId = loadAccounts().find((a) => a.userId === userId);
  if (byUserId) {
    const session: AppSession = {
      userId: byUserId.userId,
      email: byUserId.email,
      provider: "email",
      createdAt: byUserId.createdAt,
      onboardingCompleted: Boolean(onboarded[byUserId.userId]),
    };
    saveSession(session);
    clearPendingSignup();
    return session;
  }

  const pending = loadPendingSignup();
  if (!pending || pending.token !== token) {
    throw new Error("This confirmation link is invalid or has expired.");
  }
  const accounts = loadAccounts().filter((a) => a.email !== pending.email);
  accounts.push({
    userId,
    email: pending.email,
    provider: "email",
    passwordHash: pending.passwordHash,
    salt: pending.salt,
    createdAt: new Date().toISOString(),
  });
  saveAccounts(accounts);
  clearPendingSignup();
  const session: AppSession = {
    userId,
    email: pending.email,
    provider: "email",
    createdAt: new Date().toISOString(),
    onboardingCompleted: Boolean(onboarded[userId]),
  };
  saveSession(session);
  return session;
}

export async function signInWithEmail(email: string, password: string): Promise<AppSession> {
  const normalized = email.trim().toLowerCase();
  const account = loadAccounts().find((a) => a.email === normalized && a.provider === "email");
  if (!account?.passwordHash || !account.salt) {
    throw new Error("No confirmed account for this email. Create one first.");
  }
  const hash = await hashPassword(password, account.salt);
  if (hash !== account.passwordHash) {
    throw new Error("Incorrect email or password.");
  }
  const onboarded = readJson<Record<string, boolean>>("currents.onboarding.v1", {});
  const session: AppSession = {
    userId: account.userId,
    email: account.email,
    provider: "email",
    createdAt: account.createdAt,
    onboardingCompleted: Boolean(onboarded[account.userId]),
  };
  saveSession(session);
  return session;
}

export function signInWithGoogle(emailHint?: string): AppSession {
  const email = (emailHint || `google-user-${randomToken().slice(0, 8)}@gmail.com`).trim().toLowerCase();
  let account = loadAccounts().find((a) => a.email === email && a.provider === "google");
  if (!account) {
    account = {
      userId: `google-${randomToken().slice(0, 12)}`,
      email,
      provider: "google",
      createdAt: new Date().toISOString(),
    };
    const accounts = loadAccounts();
    accounts.push(account);
    saveAccounts(accounts);
  }
  const onboarded = readJson<Record<string, boolean>>("currents.onboarding.v1", {});
  const session: AppSession = {
    userId: account.userId,
    email: account.email,
    provider: "google",
    createdAt: account.createdAt,
    onboardingCompleted: Boolean(onboarded[account.userId]),
  };
  saveSession(session);
  return session;
}

export function persistOnboardingFlag(userId: string, completed: boolean): void {
  const onboarded = readJson<Record<string, boolean>>("currents.onboarding.v1", {});
  onboarded[userId] = completed;
  writeJson("currents.onboarding.v1", onboarded);
}

export function confirmationPath(token: string): string {
  return `/auth/confirm?token=${encodeURIComponent(token)}`;
}
