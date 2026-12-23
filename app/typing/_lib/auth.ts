'use client';

/**
 * Client-side interface to CBTRank Typing D1 Database Auth & Attempts APIs.
 * Keeps `cbt_typing_session_v1` synced in localStorage as a fast client mirror so
 * navbar, Passage-3 gating, and Freemium Ads react instantly without hydration flicker.
 */

export type TypingPlanTier = 'free' | 'pro';

export interface TypingUser {
  id: string;
  name: string;
  email: string;
  targetExam?: string;
  dailyGoalWpm?: number;
  emailVerified?: boolean;
  plan: TypingPlanTier;
  createdAt: string;
  /** When the active Pro Pass ends (ISO) */
  proUntil?: string;
}

export interface TypingAttemptRecord {
  id?: number;
  at: string;
  slug: string;
  examTitle?: string;
  language?: string;
  passageTitle?: string;
  netWpm: number;
  grossWpm: number;
  kdph?: number;
  accuracy: number;
  errorPercent?: number;
  fullMistakes?: number;
  halfMistakes?: number;
  backspaces?: number;
  durationSec: number;
  passed: boolean;
}

const SESSION_KEY = 'cbt_typing_session_v1';
const LOCAL_HISTORY_KEY = 'cbt_typing_history_v1';
export const TYPING_AUTH_EVENT = 'cbt-typing-auth-change';

function emitAuthChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(TYPING_AUTH_EVENT));
  }
}

export function setLocalTypingSession(user: TypingUser | null) {
  try {
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch { /* ignore */ }
  emitAuthChange();
}

export function getCurrentTypingUser(): TypingUser | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    if (!raw || !raw.email) return null;
    // The saved copy can be older than the plan's end date
    if (raw.plan === 'pro' && raw.proUntil && Date.parse(raw.proUntil) <= Date.now()) raw.plan = 'free';
    return raw as TypingUser;
  } catch {
    return null;
  }
}

export async function fetchTypingSession(): Promise<TypingUser | null> {
  try {
    const res = await fetch('/api/typing/auth/session', { cache: 'no-store' });
    if (!res.ok) return getCurrentTypingUser();
    const json = (await res.json()) as { ok?: boolean; user?: TypingUser | null; dbAvailable?: boolean };
    if (json.dbAvailable === false) {
      return getCurrentTypingUser();
    }
    const user = json.user ?? null;
    setLocalTypingSession(user);
    return user;
  } catch {
    return getCurrentTypingUser();
  }
}

export async function registerTypingUser(params: {
  name: string;
  email: string;
  password: string;
}): Promise<
  | {
      ok: true;
      pendingVerification: true;
      email: string;
      emailSent?: boolean;
      emailReason?: string;
    }
  | {
      ok: false;
      pendingVerification?: boolean;
      email?: string;
      error: string;
    }
> {
  try {
    const res = await fetch('/api/typing/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      pendingVerification?: boolean;
      email?: string;
      emailSent?: boolean;
      emailReason?: string;
      error?: string;
    };
    if (!res.ok || !json.ok || !json.pendingVerification || !json.email) {
      return {
        ok: false,
        pendingVerification: Boolean(json.pendingVerification),
        email: json.email,
        error: json.error || 'Unable to create account.',
      };
    }
    return {
      ok: true,
      pendingVerification: true,
      email: json.email,
      emailSent: Boolean(json.emailSent),
      emailReason: json.emailReason,
    };
  } catch {
    return { ok: false, error: 'Network error while creating account.' };
  }
}

export async function loginTypingUser(params: {
  email: string;
  password: string;
}): Promise<
  | { ok: true; user: TypingUser }
  | { ok: false; pendingVerification?: boolean; email?: string; error: string }
> {
  try {
    const res = await fetch('/api/typing/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      user?: TypingUser;
      pendingVerification?: boolean;
      email?: string;
      error?: string;
    };
    if (!res.ok || !json.ok || !json.user) {
      return {
        ok: false,
        pendingVerification: Boolean(json.pendingVerification),
        email: json.email,
        error: json.error || 'Invalid email or password.',
      };
    }
    setLocalTypingSession(json.user);
    return { ok: true, user: json.user };
  } catch {
    return { ok: false, error: 'Network error while signing in.' };
  }
}

export async function logoutTypingUser(): Promise<void> {
  try {
    await fetch('/api/typing/auth/logout', { method: 'POST' });
  } catch { /* ignore */ }
  setLocalTypingSession(null);
}

export async function requestTypingPasswordReset(email: string): Promise<
  | { ok: true; email: string; emailSent: boolean }
  | { ok: false; error: string }
> {
  try {
    const res = await fetch('/api/typing/auth/forgot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ step: 'request', email }),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      email?: string;
      emailSent?: boolean;
      error?: string;
    };
    if (!res.ok || !json.ok || !json.emailSent) {
      return {
        ok: false,
        error: json.error || 'Could not send password reset email right now.',
      };
    }
    return {
      ok: true,
      email: json.email || email.trim().toLowerCase(),
      emailSent: Boolean(json.emailSent),
    };
  } catch {
    return { ok: false, error: 'Network error while sending reset email.' };
  }
}

export async function verifyTypingResetToken(token: string): Promise<
  | { ok: true; email: string }
  | { ok: false; error: string }
> {
  try {
    const res = await fetch('/api/typing/auth/forgot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ step: 'verify_token', token }),
    });
    const json = (await res.json()) as { ok?: boolean; email?: string; error?: string };
    if (!res.ok || !json.ok || !json.email) {
      return {
        ok: false,
        error: json.error || 'Invalid or expired password reset link.',
      };
    }
    return { ok: true, email: json.email };
  } catch {
    return { ok: false, error: 'Network error while verifying reset link.' };
  }
}

export async function resetTypingUserPassword(params: {
  token: string;
  newPassword: string;
}): Promise<{ ok: true; email?: string } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/typing/auth/forgot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ step: 'reset', ...params }),
    });
    const json = (await res.json()) as { ok?: boolean; email?: string; error?: string };
    if (!res.ok || !json.ok) {
      return { ok: false, error: json.error || 'Unable to reset password.' };
    }
    return { ok: true, email: json.email };
  } catch {
    return { ok: false, error: 'Network error while updating password.' };
  }
}

export async function updateTypingUserProfile(params: {
  name?: string;
  plan?: TypingPlanTier;
  targetExam?: string;
  dailyGoalWpm?: number;
}): Promise<{ ok: true; user: TypingUser } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/typing/auth/session', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const json = (await res.json()) as { ok?: boolean; user?: TypingUser; error?: string };
    if (!res.ok || !json.ok || !json.user) {
      return { ok: false, error: json.error || 'Unable to update profile.' };
    }
    setLocalTypingSession(json.user);
    return { ok: true, user: json.user };
  } catch {
    return { ok: false, error: 'Network error while saving settings.' };
  }
}

export async function setTypingUserPlan(plan: TypingPlanTier): Promise<TypingUser | null> {
  const res = await updateTypingUserProfile({ plan });
  return res.ok ? res.user : null;
}

export function readLocalAttempts(): TypingAttemptRecord[] {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_HISTORY_KEY) || '[]');
    return Array.isArray(raw) ? (raw as TypingAttemptRecord[]) : [];
  } catch {
    return [];
  }
}

export async function fetchTypingAttempts(): Promise<TypingAttemptRecord[]> {
  try {
    const res = await fetch('/api/typing/attempts', { cache: 'no-store' });
    if (!res.ok) return readLocalAttempts();
    const json = (await res.json()) as { ok?: boolean; attempts?: TypingAttemptRecord[] };
    if (json.ok && Array.isArray(json.attempts)) {
      return json.attempts;
    }
    return readLocalAttempts();
  } catch {
    return readLocalAttempts();
  }
}

export async function saveTypingAttemptToDb(attempt: TypingAttemptRecord): Promise<boolean> {
  if (!getCurrentTypingUser()) return false;
  try {
    const res = await fetch('/api/typing/attempts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(attempt),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function clearTypingAttemptsInDb(): Promise<boolean> {
  try {
    const res = await fetch('/api/typing/attempts', { method: 'DELETE' });
    return res.ok;
  } catch {
    return false;
  }
}

export async function verifyTypingEmailToken(token: string): Promise<{ ok: true; user: TypingUser } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/typing/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    const json = (await res.json()) as { ok?: boolean; user?: TypingUser; error?: string };
    if (!res.ok || !json.ok || !json.user) {
      return { ok: false, error: json.error || 'Verification failed.' };
    }
    setLocalTypingSession(json.user);
    return { ok: true, user: json.user };
  } catch {
    return { ok: false, error: 'Network error while verifying email.' };
  }
}

export interface TypingTransactionRecord {
  id: string;
  planCode: string;
  planName: string;
  amountInr: number;
  currency: string;
  paymentMethod: string;
  status: string;
  referenceId: string;
  validUntil: string;
  createdAt: string;
}

export async function fetchTypingTransactions(): Promise<TypingTransactionRecord[]> {
  try {
    const res = await fetch('/api/typing/transactions', { cache: 'no-store' });
    if (!res.ok) return [];
    const json = (await res.json()) as { ok?: boolean; transactions?: TypingTransactionRecord[] };
    return json.ok && Array.isArray(json.transactions) ? json.transactions : [];
  } catch {
    return [];
  }
}

/** A payment the student started; see listUserOrders() on the server. */
export interface TypingOrderRecord {
  transactionId: string;
  gateway: string;
  planCode: string;
  planName: string;
  amountInr: number;
  paid: boolean;
  paymentId: string;
  referenceId: string;
  createdAt: string;
}

export async function fetchTypingPurchases(): Promise<{ transactions: TypingTransactionRecord[]; orders: TypingOrderRecord[] }> {
  try {
    const res = await fetch('/api/typing/transactions', { cache: 'no-store' });
    const json = (await res.json()) as { ok?: boolean; transactions?: TypingTransactionRecord[]; orders?: TypingOrderRecord[] };
    if (json.ok) return { transactions: json.transactions || [], orders: json.orders || [] };
  } catch { /* shown as empty */ }
  return { transactions: [], orders: [] };
}

export async function purchaseTypingPlan(
  planCode: 'free' | 'pro_quarterly' | 'pro_annual'
): Promise<
  | { ok: true; user: TypingUser; transaction: TypingTransactionRecord }
  | { ok: false; error: string }
> {
  try {
    const res = await fetch('/api/typing/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ planCode }),
    });
    const json = (await res.json()) as {
      ok?: boolean;
      user?: TypingUser;
      transaction?: TypingTransactionRecord;
      error?: string;
    };
    if (!res.ok || !json.ok || !json.user || !json.transaction) {
      return { ok: false, error: json.error || 'Unable to process plan activation.' };
    }
    setLocalTypingSession(json.user);
    return { ok: true, user: json.user, transaction: json.transaction };
  } catch {
    return { ok: false, error: 'Network error while updating plan.' };
  }
}

export async function resendTypingVerificationEmail(email?: string): Promise<{
  ok: boolean;
  emailSent?: boolean;
  alreadyVerified?: boolean;
  emailReason?: string;
  error?: string;
}> {
  try {
    const res = await fetch('/api/typing/auth/resend-verification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(email ? { email } : {}),
    });
    return (await res.json()) as {
      ok: boolean;
      emailSent?: boolean;
      alreadyVerified?: boolean;
      emailReason?: string;
      error?: string;
    };
  } catch {
    return { ok: false, error: 'Network error while sending verification email.' };
  }
}
