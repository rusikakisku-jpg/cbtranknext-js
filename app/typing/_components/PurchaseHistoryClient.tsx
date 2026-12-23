'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  fetchTypingPurchases,
  fetchTypingSession,
  getCurrentTypingUser,
  TYPING_AUTH_EVENT,
  type TypingOrderRecord,
  type TypingTransactionRecord,
  type TypingUser,
} from '../_lib/auth';
import './purchases-pro.css';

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
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');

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
    for (const item of entries) {
      if (item.kind === 'success') {
        successCount += 1;
      } else {
        failedCount += 1;
      }
    }
    return { total: entries.length, successCount, failedCount };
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
      <div className="tp-container tppu-wrap">
        <div className="tppu-card">Loading your purchase history...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="tp-container tppu-wrap">
        <div className="tppu-gate">
          <h1 style={{ margin: '0 0 10px', fontSize: '1.5rem', fontWeight: 800 }}>Login to View Purchase History</h1>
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

  return (
    <div className="tp-container tppu-wrap">
      {/* Table / Mobile Card Section */}
      <section className="tppu-card">
        <div className="tppu-toolbar">
          <div className="tppu-filters" role="tablist" aria-label="Filter purchases by status">
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'all'}
              className={`tppu-filter-btn${filter === 'all' ? ' active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All ({stats.total})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'success'}
              className={`tppu-filter-btn${filter === 'success' ? ' active' : ''}`}
              onClick={() => setFilter('success')}
            >
              Success ({stats.successCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'failed'}
              className={`tppu-filter-btn${filter === 'failed' ? ' active' : ''}`}
              onClick={() => setFilter('failed')}
            >
              Failed / Not Paid ({stats.failedCount})
            </button>
          </div>

          <input
            type="search"
            className="tppu-search"
            aria-label="Search purchases"
            placeholder="Search Ref ID, Txn ID, plan, method..."
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>

        {entries.length === 0 ? (
          <div className="tppu-empty">
            <p style={{ margin: '0 0 12px', color: 'var(--tp-muted)', fontSize: '0.92rem' }}>
              No purchases or payment attempts found yet. Once you start a checkout or activate a plan, every successful and failed record will appear here.
            </p>
            <Link href="/typing/pricing" className="tp-btn tp-btn-outline">
              Explore Pricing &amp; Plans →
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div className="tppu-empty">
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
          <>
            {/* Desktop / Tablet Landscape Table */}
            <div className="tppu-table-wrap">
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
                        <span className={item.kind === 'success' ? 'tppu-status-ok' : 'tppu-status-fail'}>
                          {item.statusLabel}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile / Narrow Tablet Stacked Cards (zero horizontal scroll) */}
            <div className="tppu-cards">
              {filtered.map(item => (
                <article key={`m-${item.key}`} className="tppu-mcard">
                  <div className="tppu-mcard-top">
                    <div style={{ minWidth: 0 }}>
                      <div className="tppu-mcard-plan">{item.planName}</div>
                      <div className="tppu-mcard-code"><code>{item.planCode}</code></div>
                    </div>
                    <span className={item.kind === 'success' ? 'tppu-status-ok' : 'tppu-status-fail'}>
                      {item.statusLabel}
                    </span>
                  </div>

                  <div className="tppu-mcard-amount">₹{item.amountInr}</div>

                  <div className="tppu-mcard-grid">
                    <div className="tppu-mcard-field">
                      <div className="tppu-mcard-k">Date &amp; Time</div>
                      <div className="tppu-mcard-v">{formatDateTime(item.createdAt)}</div>
                    </div>
                    <div className="tppu-mcard-field">
                      <div className="tppu-mcard-k">Valid Until</div>
                      <div className="tppu-mcard-v">
                        {item.kind === 'success' ? formatDateOnly(item.validUntil) : '—'}
                      </div>
                    </div>
                    <div className="tppu-mcard-field">
                      <div className="tppu-mcard-k">Reference ID</div>
                      <div className="tppu-mcard-v"><code>{item.referenceId}</code></div>
                    </div>
                    <div className="tppu-mcard-field">
                      <div className="tppu-mcard-k">Transaction ID</div>
                      <div className="tppu-mcard-v"><code>{item.transactionId}</code></div>
                    </div>
                    <div className="tppu-mcard-field wide">
                      <div className="tppu-mcard-k">Method / Gateway</div>
                      <div className="tppu-mcard-v">
                        {item.method}
                        {item.paymentId && (
                          <div style={{ marginTop: '3px', fontSize: '0.75rem', color: '#64748b' }}>
                            Payment ID: <code>{item.paymentId}</code>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        <p className="tppu-note">
          Note: If money was deducted for an order showing <strong>FAILED / NOT PAID</strong>, it usually updates automatically once your bank confirms the payment. If it does not update, contact us via{' '}
          <Link href="/typing/contact" style={{ color: '#4f46e5', fontWeight: 700 }}>
            Contact Support
          </Link>{' '}
          with your Reference ID.
        </p>
      </section>
    </div>
  );
}
