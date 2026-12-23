/**
 * Read-only admin view of /typing users (tables are owned by app/typing/_lib).
 * Password hashes and verification/reset tokens are never selected.
 */
import { ensurePaymentSchema } from '../../typing/_lib/payments';
import type { D1DatabaseLike } from '../../typing/_lib/db';
import { d1All, AdminDbError } from './db';
import { getD1 } from './env';

export type UserStatus = 'pro' | 'expired' | 'free';
const PAGE_SIZE = 25;

async function ready() {
  const db = getD1() as D1DatabaseLike | null;
  if (!db) throw new AdminDbError('Cloudflare D1 binding "DB" is not available.');
  await ensurePaymentSchema(db); // also makes sure the users and transactions tables exist
}

/**
 * Real status right now, same rules as applyPlanExpiry(): a student whose plan has ended but who has
 * not come back yet is still stored as 'pro', and must be shown as expired. Takes the time twice.
 */
const USERS = `WITH ends AS (
    SELECT user_id, MAX(CASE WHEN valid_until = '' THEN '9999' ELSE valid_until END) AS until
    FROM typing_transactions WHERE plan_code <> 'free' AND status = 'completed' GROUP BY user_id
  ), users AS (
    SELECT u.id, u.name, u.email, u.email_verified, u.target_exam, u.daily_goal_wpm, u.created_at,
      CASE WHEN u.plan = 'pro' AND (e.until IS NULL OR e.until > ?) THEN 'pro'
           WHEN e.until <= ? THEN 'expired' ELSE 'free' END AS state
    FROM typing_users u LEFT JOIN ends e ON e.user_id = u.id
  )`;

/** Money really received: only orders the payment gateway confirmed (old free trials carry a price too). */
const PAID = "EXISTS (SELECT 1 FROM typing_payment_orders o WHERE o.status = 'paid' AND 'txn_' || o.order_id = t.id)";

const s = (v: unknown) => String(v ?? '');

function mapUser(r: Record<string, unknown>) {
  return {
    id: s(r.id),
    name: s(r.name),
    email: s(r.email),
    verified: Number(r.email_verified || 0) === 1,
    status: s(r.state) as UserStatus,
    registeredAt: s(r.created_at),
  };
}

export async function userStats() {
  await ready();
  const now = new Date();
  const ist = new Date(now.getTime() + 330 * 60_000);
  const todayStart = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - 330 * 60_000).toISOString();
  const [[u], [p]] = await Promise.all([
    d1All(
      `${USERS} SELECT COUNT(*) AS total, SUM(email_verified = 1) AS verified, SUM(created_at >= ?) AS today,
         SUM(state = 'pro') AS pro, SUM(state = 'expired') AS expired FROM users`,
      [now.toISOString(), now.toISOString(), todayStart]
    ),
    d1All("SELECT COUNT(*) AS n, COALESCE(SUM(amount_inr), 0) AS total FROM typing_payment_orders WHERE status = 'paid'"),
  ]);
  const n = (v: unknown) => Number(v || 0);
  return { total: n(u?.total), verified: n(u?.verified), today: n(u?.today), pro: n(u?.pro), expired: n(u?.expired), payments: n(p?.n), revenue: n(p?.total) };
}

export async function listUsers(input: { q: string; status: string; page: number }) {
  await ready();
  const now = new Date().toISOString();
  const where: string[] = [];
  const params: unknown[] = [now, now];
  const q = input.q.trim().toLowerCase().slice(0, 100);
  if (q) {
    where.push('(instr(lower(name), ?) > 0 OR instr(lower(email), ?) > 0)');
    params.push(q, q);
  }
  if (input.status === 'pro' || input.status === 'expired' || input.status === 'free') {
    where.push('state = ?');
    params.push(input.status);
  }
  const filter = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = Number((await d1All(`${USERS} SELECT COUNT(*) AS n FROM users ${filter}`, params))[0]?.n || 0);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, input.page), pages);
  // The purchase shown is the one that decides the end date
  const rows = await d1All(
    `${USERS}, page AS (SELECT * FROM users ${filter} ORDER BY created_at DESC, id LIMIT ? OFFSET ?)
     SELECT page.*, t.plan_name, t.amount_inr, t.valid_until, t.created_at AS bought_at, ${PAID} AS paid
     FROM page LEFT JOIN typing_transactions t ON t.id = (
       SELECT x.id FROM typing_transactions x
       WHERE x.user_id = page.id AND x.plan_code <> 'free' AND x.status = 'completed'
       ORDER BY x.valid_until = '' DESC, x.valid_until DESC, x.created_at DESC LIMIT 1)
     ORDER BY page.created_at DESC, page.id`,
    [...params, PAGE_SIZE, (page - 1) * PAGE_SIZE]
  );
  return {
    total,
    page,
    pages,
    users: rows.map(r => ({
      ...mapUser(r),
      purchase: r.plan_name
        ? { plan: s(r.plan_name), amount: Number(r.amount_inr || 0), paid: Number(r.paid) === 1, boughtAt: s(r.bought_at), validUntil: s(r.valid_until) }
        : null,
    })),
  };
}

export async function userDetail(id: string) {
  await ready();
  const now = new Date().toISOString();
  const [rows, purchases, tests, totals] = await Promise.all([
    d1All(`${USERS} SELECT * FROM users WHERE id = ?`, [now, now, id]),
    d1All(
      `SELECT t.id, t.plan_code, t.plan_name, t.amount_inr, t.payment_method, t.reference_id, t.valid_until, t.created_at, ${PAID} AS paid,
         (SELECT o.payment_id FROM typing_payment_orders o WHERE 'txn_' || o.order_id = t.id) AS payment_id
       FROM typing_transactions t WHERE t.user_id = ? ORDER BY t.created_at DESC LIMIT 100`,
      [id]
    ),
    d1All('SELECT id, exam_title, language, net_wpm, accuracy, passed, created_at FROM typing_attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT 20', [id]),
    d1All('SELECT COUNT(*) AS n, COALESCE(MAX(net_wpm), 0) AS best FROM typing_attempts WHERE user_id = ?', [id]),
  ]);
  const u = rows[0];
  if (!u) throw new Error('User not found.');
  return {
    user: { ...mapUser(u), targetExam: s(u.target_exam), dailyGoalWpm: Number(u.daily_goal_wpm || 0) },
    testCount: Number(totals[0]?.n || 0),
    bestWpm: Number(totals[0]?.best || 0),
    purchases: purchases.map(t => ({
      id: s(t.id), planCode: s(t.plan_code), plan: s(t.plan_name), amount: Number(t.amount_inr || 0), paid: Number(t.paid) === 1,
      method: s(t.payment_method), referenceId: s(t.reference_id), paymentId: s(t.payment_id), validUntil: s(t.valid_until), boughtAt: s(t.created_at),
    })),
    tests: tests.map(t => ({
      id: Number(t.id), exam: s(t.exam_title), language: s(t.language), netWpm: Number(t.net_wpm || 0), accuracy: Number(t.accuracy || 0),
      passed: Number(t.passed || 0) === 1, at: s(t.created_at),
    })),
  };
}

export type AdminUserStats = Awaited<ReturnType<typeof userStats>>;
export type AdminUserList = Awaited<ReturnType<typeof listUsers>>;
export type AdminUserDetail = Awaited<ReturnType<typeof userDetail>>;
