'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchTypingPurchases,
  fetchTypingSession,
  getCurrentTypingUser,
  TYPING_AUTH_EVENT,
  type TypingOrderRecord,
  type TypingTransactionRecord,
  type TypingUser,
} from '../_lib/auth';

type StatusFilter = 'all' | 'success' | 'failed';

interface PurchaseEntry {
  key: string;
  referenceId: string;
  transactionId: string;
  paymentId: string;
  planName: string;
  planCode: string;
  amountInr: number;
  method: string;
  validUntil: string;
  createdAt: string;
  timestamp: number;
  kind: 'success' | 'failed';
  statusLabel: string;
  source: 'transaction' | 'order';
}

function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateOnly(iso: string): string {
  if (!iso) return 'Lifetime';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function buildUnifiedEntries(
  transactions: TypingTransactionRecord[],
  orders: TypingOrderRecord[]
): PurchaseEntry[] {
  const orderByTx = new Map(orders.map(o => [o.transactionId, o]));
  const txIds = new Set(transactions.map(t => t.id));
  const list: PurchaseEntry[] = [];

  for (const tx of transactions) {
    const rawStatus = (tx.status || 'completed').trim().toLowerCase();
    const isSuccess = rawStatus === 'completed' || rawStatus === 'paid' || rawStatus === 'success';
    const matchedOrder = orderByTx.get(tx.id);
    list.push({
      key: `tx-${tx.id}`,
      referenceId: tx.referenceId || '—',
      transactionId: tx.id,
      paymentId: matchedOrder?.paymentId || '',
      planName: tx.planName || tx.planCode,
      planCode: tx.planCode,
      amountInr: Number(tx.amountInr || 0),
      method: tx.paymentMethod || matchedOrder?.gateway || '—',
      validUntil: tx.validUntil || '',
      createdAt: tx.createdAt || '',
      timestamp: Date.parse(tx.createdAt || '') || 0,
      kind: isSuccess ? 'success' : 'failed',
      statusLabel: isSuccess ? (rawStatus === 'completed' ? 'COMPLETED' : 'SUCCESS') : rawStatus.toUpperCase(),
      source: 'transaction',
    });
  }

  for (const o of orders) {
    if (txIds.has(o.transactionId)) continue;
    list.push({
      key: `ord-${o.transactionId}`,
      referenceId: o.referenceId || '—',
      transactionId: o.transactionId,
      paymentId: o.paymentId || '',
      planName: o.planName || o.planCode,
      planCode: o.planCode,
      amountInr: Number(o.amountInr || 0),
      method: o.gateway || 'Online Payment',
      validUntil: '',
      createdAt: o.createdAt || '',
      timestamp: Date.parse(o.createdAt || '') || 0,
      kind: o.paid ? 'success' : 'failed',
      statusLabel: o.paid ? 'PAID' : 'FAILED / NOT PAID',
      source: 'order',
    });
  }

  list.sort((a, b) => b.timestamp - a.timestamp);
  return list;
}

export default function PurchaseHistoryClient() {
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<TypingUser | null>(null);
  const [transactions, setTransactions] = useState<TypingTransactionRecord[]>([]);
  const [orders, setOrders] = useState<TypingOrderRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');

  const loadPurchases = useCallback(async () => {
    setLoadingData(true);
    try {
      const data = await fetchTypingPurchases();
      setTransactions(data.transactions);
      setOrders(data.orders);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const init = async () => {
      const local = getCurrentTypingUser();
      if (local && active) {
        setUser(local);
      }

      const fresh = await fetchTypingSession();
      if (!active) return;
      setUser(fresh);
      if (fresh) {
        const data = await fetchTypingPurchases();
        if (active) {
          setTransactions(data.transactions);
          setOrders(data.orders);
        }
      } else {
        setTransactions([]);
        setOrders([]);
      }
      setMounted(true);
    };

    void init();

    const sync = () => setUser(getCurrentTypingUser());
    window.addEventListener(TYPING_AUTH_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      active = false;
      window.removeEventListener(TYPING_AUTH_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const entries = useMemo(() => buildUnifiedEntries(transactions, orders), [transactions, orders]);

  const stats = useMemo(() => {
    let successCount = 0;
    let failedCount = 0;
    let totalSpent = 0;
    for (const item of entries) {
      if (item.kind === 'success') {
        successCount += 1;
        totalSpent += item.amountInr;
      } else {
        failedCount += 1;
      }
    }
    return { total: entries.length, successCount, failedCount, totalSpent };
  }, [entries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter(item => {
      if (filter !== 'all' && item.kind !== filter) return false;
      if (!q) return true;
      return (
        item.referenceId.toLowerCase().includes(q) ||
        item.transactionId.toLowerCase().includes(q) ||
        item.paymentId.toLowerCase().includes(q) ||
        item.planName.toLowerCase().includes(q) ||
        item.planCode.toLowerCase().includes(q) ||
        item.method.toLowerCase().includes(q) ||
        item.statusLabel.toLowerCase().includes(q)
      );
    });
  }, [entries, filter, query]);

  if (!mounted) {
    return (
      <div className="tp-container" style={{ paddingTop: '36px', paddingBottom: '48px' }}>
        <div className="tp-card">Loading your purchase history...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="tp-container" style={{ paddingTop: '40px', paddingBottom: '52px' }}>
        <div className="tp-card" style={{ maxWidth: '580px', margin: '0 auto', textAlign: 'center', padding: '34px 24px' }}>
          <h1 style={{ margin: '0 0 10px', fontSize: '1.6rem', fontWeight: 800 }}>Login to View Purchase History</h1>
          <p style={{ margin: '0 0 20px', color: 'var(--tp-muted)', fontSize: '0.94rem' }}>
            Sign in to view all your completed, failed, and incomplete plan purchases and payment receipts.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
            <Link href="/typing/login?next=/typing/purchases" className="tp-btn tp-btn-primary">
              Login
            </Link>
            <Link href="/typing/signup?next=/typing/purchases" className="tp-btn tp-btn-outline">
              Create Free Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeProTx = transactions.find(t => t.planCode !== 'free' && t.validUntil && Date.parse(t.validUntil) > Date.now());

  return (
    <div className="tp-container" style={{ paddingTop: '28px', paddingBottom: '56px' }}>
      {/* Header Card */}
      <section className="tp-card" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '14px' }}>
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <h1 style={{ margin: 0, fontSize: 'clamp(1.35rem, 2.5vw, 1.75rem)', fontWeight: 800 }}>
                Purchase History
              </h1>
              <span className={`tp-status-pill ${user.plan === 'pro' ? 'pro' : 'muted'}`}>
                {user.plan === 'pro' ? '★ PRO PASS ACTIVE' : 'FREE PLAN'}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--tp-muted)' }}>
              All your plan purchases, payment attempts, successful receipts, and failed/incomplete orders.
              {user.plan === 'pro' && activeProTx?.validUntil
                ? ` • Valid until ${formatDateOnly(activeProTx.validUntil)}`
                : ''}
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              className="tp-btn tp-btn-outline"
              disabled={loadingData}
              onClick={() => void loadPurchases()}
            >
              {loadingData ? 'Refreshing...' : '↻ Refresh'}
            </button>
            <Link href="/typing/pricing" className="tp-btn tp-btn-primary">
              {user.plan === 'pro' ? 'View Plans' : 'Upgrade to Pro Pass →'}
            </Link>
          </div>
        </div>
      </section>

      {/* Summary KPI Cards */}
      <section className="tp-grid-4" style={{ marginBottom: '20px' }}>
        <div className="tp-metric-card">
          <div className="tp-metric-label">Total Purchases</div>
          <div className="tp-metric-value">{stats.total}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--tp-subtle)', marginTop: '4px' }}>
            All recorded orders &amp; plans
          </div>
        </div>

        <div className="tp-metric-card">
          <div className="tp-metric-label">Success / Completed</div>
          <div className="tp-metric-value" style={{ color: 'var(--tp-success)' }}>{stats.successCount}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--tp-subtle)', marginTop: '4px' }}>
            Activated &amp; confirmed
          </div>
        </div>

        <div className="tp-metric-card">
          <div className="tp-metric-label">Failed / Not Paid</div>
          <div className="tp-metric-value" style={{ color: '#b91c1c' }}>{stats.failedCount}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--tp-subtle)', marginTop: '4px' }}>
            Incomplete or failed attempts
          </div>
        </div>

        <div className="tp-metric-card">
          <div className="tp-metric-label">Total Paid</div>
          <div className="tp-metric-value" style={{ color: 'var(--tp-primary)' }}>₹{stats.totalSpent}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--tp-subtle)', marginTop: '4px' }}>
            Confirmed successful payments
          </div>
        </div>
      </section>

      {/* Table Section */}
      <section className="tp-card" style={{ marginBottom: 0 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }} role="tablist" aria-label="Filter purchases by status">
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'all'}
              className={`tp-btn ${filter === 'all' ? 'tp-btn-primary' : 'tp-btn-outline'}`}
              style={{ padding: '8px 14px', fontSize: '0.84rem' }}
              onClick={() => setFilter('all')}
            >
              All ({stats.total})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'success'}
              className={`tp-btn ${filter === 'success' ? 'tp-btn-primary' : 'tp-btn-outline'}`}
              style={{ padding: '8px 14px', fontSize: '0.84rem' }}
              onClick={() => setFilter('success')}
            >
              Success ({stats.successCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'failed'}
              className={`tp-btn ${filter === 'failed' ? 'tp-btn-primary' : 'tp-btn-outline'}`}
              style={{ padding: '8px 14px', fontSize: '0.84rem' }}
              onClick={() => setFilter('failed')}
            >
              Failed / Not Paid ({stats.failedCount})
            </button>
          </div>

          <input
            type="search"
            className="tp-input"
            aria-label="Search purchases"
            placeholder="Search Ref ID, Txn ID, plan, method..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            style={{ width: '100%', maxWidth: '290px', margin: 0 }}
          />
        </div>

        {entries.length === 0 ? (
          <div
            style={{
              padding: '32px 18px',
              textAlign: 'center',
              background: '#f8fafc',
              borderRadius: '14px',
              border: '1px dashed var(--tp-border)',
            }}
          >
            <p style={{ margin: '0 0 12px', color: 'var(--tp-muted)', fontSize: '0.92rem' }}>
              No purchases or payment attempts found yet. Once you start a checkout or activate a plan, every successful and failed record will appear here.
            </p>
            <Link href="/typing/pricing" className="tp-btn tp-btn-outline">
              Explore Pricing &amp; Plans →
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div
            style={{
              padding: '28px 18px',
              textAlign: 'center',
              background: '#f8fafc',
              borderRadius: '14px',
              border: '1px dashed var(--tp-border)',
            }}
          >
            <p style={{ margin: '0 0 10px', color: 'var(--tp-muted)', fontSize: '0.92rem' }}>
              No records match your current filter or search.
            </p>
            <button
              type="button"
              className="tp-btn tp-btn-outline"
              onClick={() => {
                setFilter('all');
                setQuery('');
              }}
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="tp-table">
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Reference ID</th>
                  <th>Transaction ID</th>
                  <th>Plan</th>
                  <th>Amount</th>
                  <th>Method / Gateway</th>
                  <th>Valid Until</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(item => (
                  <tr key={item.key}>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(item.createdAt)}</td>
                    <td><code>{item.referenceId}</code></td>
                    <td><code>{item.transactionId}</code></td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{item.planName}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--tp-subtle)' }}>
                        <code>{item.planCode}</code>
                      </div>
                    </td>
                    <td><strong>₹{item.amountInr}</strong></td>
                    <td>
                      <div>{item.method}</div>
                      {item.paymentId && (
                        <div style={{ fontSize: '0.74rem', color: 'var(--tp-subtle)' }}>
                          Payment ID: <code>{item.paymentId}</code>
                        </div>
                      )}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {item.kind === 'success' ? formatDateOnly(item.validUntil) : '—'}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {item.kind === 'success' ? (
                        <span className="tp-status-pill ok">{item.statusLabel}</span>
                      ) : (
                        <span
                          className="tp-status-pill"
                          style={{
                            background: '#fef2f2',
                            color: '#b91c1c',
                            border: '1px solid #fecaca',
                          }}
                        >
                          {item.statusLabel}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p style={{ margin: '14px 0 0', fontSize: '0.8rem', color: 'var(--tp-subtle)', lineHeight: 1.55 }}>
          Note: If money was deducted for an order showing <strong>FAILED / NOT PAID</strong>, it usually updates automatically once your bank confirms the payment. Click <strong>Refresh</strong> or contact us via{' '}
          <Link href="/typing/contact" style={{ color: 'var(--tp-primary)', fontWeight: 700 }}>
            Contact Support
          </Link>{' '}
          with your Reference ID.
        </p>
      </section>
    </div>
  );
}
