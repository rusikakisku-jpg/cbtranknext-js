'use client';

/**
 * Lightweight client-side auth & freemium plan state for /typing.
 * Stores accounts and active session cleanly in localStorage so /typing stays
 * completely isolated from CBTRank's main D1/admin system until a dedicated
 * payment gateway & user DB are connected.
 */

export type TypingPlanTier = 'free' | 'pro';

export interface TypingUser {
  id: string;
  name: string;
  email: string;
  targetExam?: string;
  plan: TypingPlanTier;
  createdAt: string;
}

interface StoredAccount extends TypingUser {
  passwordHash: string;
}

const ACCOUNTS_KEY = 'cbt_typing_accounts_v1';
const SESSION_KEY = 'cbt_typing_session_v1';
export const TYPING_AUTH_EVENT = 'cbt-typing-auth-change';

function hashPassword(raw: string): string {
  // Deterministic lightweight obfuscation for local browser account storage
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `h1_${(h >>> 0).toString(16)}_${raw.length}`;
}

function readAccounts(): StoredAccount[] {
  try {
    const raw = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function writeAccounts(list: StoredAccount[]) {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
  } catch { /* ignore */ }
}

function emitAuthChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(TYPING_AUTH_EVENT));
  }
}

export function getCurrentTypingUser(): TypingUser | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    if (!raw || !raw.email) return null;
    return raw as TypingUser;
  } catch {
    return null;
  }
}

export function registerTypingUser(params: {
  name: string;
  email: string;
  password: string;
  targetExam?: string;
}): { ok: true; user: TypingUser } | { ok: false; error: string } {
  const name = params.name.trim();
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (name.length < 2) return { ok: false, error: 'Please enter your full name (at least 2 characters).' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Please enter a valid email address.' };
  if (password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };

  const accounts = readAccounts();
  if (accounts.some(a => a.email === email)) {
    return { ok: false, error: 'An account with this email already exists. Please login instead.' };
  }

  const user: TypingUser = {
    id: `usr_${Date.now().toString(36)}`,
    name,
    email,
    targetExam: params.targetExam?.trim() || undefined,
    plan: 'free',
    createdAt: new Date().toISOString(),
  };

  accounts.push({ ...user, passwordHash: hashPassword(password) });
  writeAccounts(accounts);
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  } catch { /* ignore */ }
  emitAuthChange();
  return { ok: true, user };
}

export function loginTypingUser(params: {
  email: string;
  password: string;
}): { ok: true; user: TypingUser } | { ok: false; error: string } {
  const email = params.email.trim().toLowerCase();
  const password = params.password;
  if (!email || !password) return { ok: false, error: 'Email and password are required.' };

  const accounts = readAccounts();
  const found = accounts.find(a => a.email === email);
  if (!found || found.passwordHash !== hashPassword(password)) {
    return { ok: false, error: 'Invalid email or password.' };
  }

  const sessionUser: TypingUser = {
    id: found.id,
    name: found.name,
    email: found.email,
    targetExam: found.targetExam,
    plan: found.plan || 'free',
    createdAt: found.createdAt,
  };
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
  } catch { /* ignore */ }
  emitAuthChange();
  return { ok: true, user: sessionUser };
}

export function logoutTypingUser() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch { /* ignore */ }
  emitAuthChange();
}

export function setTypingUserPlan(plan: TypingPlanTier): TypingUser | null {
  const cur = getCurrentTypingUser();
  if (!cur) return null;
  const updated: TypingUser = { ...cur, plan };
  const accounts = readAccounts().map(a => (a.email === cur.email ? { ...a, plan } : a));
  writeAccounts(accounts);
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(updated));
  } catch { /* ignore */ }
  emitAuthChange();
  return updated;
}

export function verifyTypingUserEmail(emailRaw: string): { ok: true } | { ok: false; error: string } {
  const email = emailRaw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Please enter a valid registered email address.' };
  }
  const accounts = readAccounts();
  if (!accounts.some(a => a.email === email)) {
    return { ok: false, error: 'No account found with this email in this browser.' };
  }
  return { ok: true };
}

export function resetTypingUserPassword(params: {
  email: string;
  newPassword: string;
}): { ok: true } | { ok: false; error: string } {
  const email = params.email.trim().toLowerCase();
  const newPassword = params.newPassword;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Please enter your registered email address.' };
  }
  if (newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters.' };
  }

  const accounts = readAccounts();
  const idx = accounts.findIndex(a => a.email === email);
  if (idx === -1) {
    return { ok: false, error: 'No account found with this email in this browser.' };
  }

  accounts[idx] = { ...accounts[idx], passwordHash: hashPassword(newPassword) };
  writeAccounts(accounts);
  return { ok: true };
}
