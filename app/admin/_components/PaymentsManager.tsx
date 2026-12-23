'use client';
/** Admin → Typing Payments: choose Razorpay or Cashfree, and see recent Pro Pass orders. */
import { useCallback, useEffect, useState } from 'react';
import './coupons-admin.css';

interface Gw { id: 'razorpay' | 'cashfree'; ready: boolean; testMode: boolean; webhookReady: boolean }
interface Order {
  order_id: string; gateway: string; plan_name: string; amount_inr: number; coupon_code: string;
  status: string; payment_id: string; reference_id: string; created_at: string; email: string | null;
}
interface Data { active: string | null; gateways: Gw[]; orders: Order[] }

const NAME = { razorpay: 'Razorpay', cashfree: 'Cashfree' };
const SECRETS = {
  razorpay: 'RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET',
  cashfree: 'CASHFREE_CLIENT_ID, CASHFREE_CLIENT_SECRET',
};
const HOOK = {
  razorpay: 'https://cbtrank.com/api/typing/payments/webhook',
  cashfree: 'https://cbtrank.com/api/typing/payments/cashfree-webhook',
};
const ist = (iso: string) => new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });

export default function PaymentsManager({ base }: { base: string }) {
  const api = `${base}/api/payments`;
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(api, { cache: 'no-store', headers: { Accept: 'application/json' } });
      const j = (await res.json()) as Data & { ok?: boolean; error?: string };
      if (!j.ok) throw new Error(j.error || `HTTP ${res.status}`);
      setData(j);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load payments.');
    }
  }, [api]);
  useEffect(() => { load(); }, [load]);

  const choose = async (g: Gw) => {
    if (!confirm(`Use ${NAME[g.id]} for all new Pro Pass payments?`)) return;
    setBusy(true); setError(''); setToast('');
    try {
      const res = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ gateway: g.id }) });
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!j.ok) throw new Error(j.error || `HTTP ${res.status}`);
      setToast(`✅ ${NAME[g.id]} is now used for new payments`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not change the gateway.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="cbt-coupons">
      <div className="admin-card">
        <div className="admin-card-header">
          <div>
            <h2>💳 Payment Gateway</h2>
            <div className="cp-sub">New Pro Pass payments use the active gateway. Payments already started still complete after a switch.</div>
          </div>
        </div>
        {error && <div className="cp-err" role="alert">⚠️ {error}</div>}
        {toast && <div className="cp-ok" role="status">{toast}</div>}
        {data && !data.active && <div className="cp-err">Online payment is OFF: no gateway is ready. Add the API keys in Cloudflare Pages → Settings → Variables and Secrets, then redeploy.</div>}
        {!data && !error && <div className="cp-empty">Loading…</div>}
        {data?.gateways.map(g => (
          <article key={g.id} className="cp-item" data-gateway={g.id}>
            <div className="cp-head">
              <strong>{NAME[g.id]}</strong>
              <span className={`cp-pill ${data.active === g.id ? 'ok' : 'off'}`}>{data.active === g.id ? 'Active' : 'Not active'}</span>
              <span className={`cp-pill ${g.ready ? 'ok' : 'bad'}`}>{g.ready ? 'Keys added' : 'Keys missing'}</span>
              {g.testMode && <span className="cp-pill wait">TEST MODE</span>}
              {g.ready && !g.webhookReady && <span className="cp-pill bad">Webhook secret missing</span>}
            </div>
            {g.testMode && <div className="cp-dim">Test keys accept fake payments, so anyone could get Pro without paying. Use live keys on the live website.</div>}
            <div className="cp-meta">
              <span>Secrets: <code>{SECRETS[g.id]}</code></span>
              <span style={{ overflowWrap: 'anywhere' }}>Webhook URL: <code>{HOOK[g.id]}</code></span>
            </div>
            {data.active !== g.id && (
              <div className="cp-btns"><button type="button" className="btn btn-primary btn-sm" disabled={busy || !g.ready} onClick={() => choose(g)}>Use {NAME[g.id]}</button></div>
            )}
          </article>
        ))}
      </div>

      <div className="admin-card">
        <div className="admin-card-header">
          <h2>Recent Orders</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={load}>↻ Refresh</button>
        </div>
        {data?.orders.length === 0 && <div className="cp-empty">No payment orders yet.</div>}
        {data?.orders.map(o => (
          <article key={o.order_id} className="cp-item">
            <div className="cp-head">
              <strong>₹{o.amount_inr}</strong>
              <span className={`cp-pill ${o.status === 'paid' ? 'ok' : 'off'}`}>{o.status === 'paid' ? 'Paid' : 'Not paid'}</span>
              <span className="cp-dim">{o.plan_name}</span>
            </div>
            <div className="cp-meta" style={{ overflowWrap: 'anywhere' }}>
              <span>{o.email || 'Deleted user'}</span>
              <span>{NAME[o.gateway as Gw['id']] || o.gateway}</span>
              <span>Ref: {o.reference_id}</span>
              {o.payment_id && <span>Payment ID: {o.payment_id}</span>}
              {o.coupon_code && <span>Coupon: {o.coupon_code}</span>}
              <span>{ist(o.created_at)}</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
