'use client';
/** Admin → Typing Coupon Codes: create, edit, switch on/off, delete, and see who used a coupon. */
import { useCallback, useEffect, useRef, useState } from 'react';
import './coupons-admin.css';

interface Coupon {
  id: number; code: string; description: string;
  discountType: 'percent' | 'flat'; discountValue: number; maxDiscount: number;
  planScope: 'all' | 'pro_quarterly' | 'pro_annual';
  startsAt: string; expiresAt: string; maxUses: number; perUserLimit: number;
  isActive: boolean; usedTotal: number; discountGiven: number;
}
interface Use {
  id: number; userName: string; userEmail: string; referenceId: string; planCode: string;
  originalAmount: number; discountAmount: number; finalAmount: number; createdAt: string;
}

const PLAN: Record<string, string> = { all: 'All Pro plans', pro_quarterly: 'Quarterly', pro_annual: 'Annual' };
const EMPTY = {
  code: '', description: '', discountType: 'percent', discountValue: '10', maxDiscount: '0',
  planScope: 'all', startsAt: '', expiresAt: '', maxUses: '0', perUserLimit: '1', isActive: true,
};
type Form = typeof EMPTY;

const ist = (iso: string) => new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
/** ISO UTC → value for <input type="datetime-local"> in Indian time */
const toLocalInput = (iso: string) => (iso ? new Date(Date.parse(iso) + 330 * 60_000).toISOString().slice(0, 16) : '');

function statusOf(c: Coupon): [string, string] {
  const now = Date.now();
  if (!c.isActive) return ['off', 'Off'];
  if (c.expiresAt && Date.parse(c.expiresAt) <= now) return ['bad', 'Expired'];
  if (c.maxUses > 0 && c.usedTotal >= c.maxUses) return ['bad', 'Limit reached'];
  if (c.startsAt && Date.parse(c.startsAt) > now) return ['wait', 'Scheduled'];
  return ['ok', 'Active'];
}

export default function CouponsManager({ base }: { base: string }) {
  const api = `${base}/api/coupons`;
  const [list, setList] = useState<Coupon[] | null>(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [f, setF] = useState<Form>(EMPTY);
  const [uses, setUses] = useState<{ id: number; rows: Use[] | null } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(api, { cache: 'no-store', headers: { Accept: 'application/json' } });
      const j = (await res.json()) as { ok?: boolean; error?: string; coupons?: Coupon[] };
      if (!j.ok) throw new Error(j.error || `HTTP ${res.status}`);
      setList(j.coupons || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load coupons.');
    }
  }, [api]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const send = async (body: Record<string, unknown>, done: string): Promise<boolean> => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(api, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!j.ok) throw new Error(j.error || `HTTP ${res.status}`);
      setToast(done);
      await load();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const set = (k: keyof Form, v: string | boolean) => setF(prev => ({ ...prev, [k]: v }));
  const reset = () => { setEditId(null); setF(EMPTY); setError(''); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await send({ action: editId ? 'update' : 'create', id: editId, ...f }, editId ? '✅ Coupon updated' : '✅ Coupon created');
    if (ok) reset();
  };

  const edit = (c: Coupon) => {
    setEditId(c.id);
    setError('');
    setF({
      code: c.code, description: c.description, discountType: c.discountType, discountValue: String(c.discountValue),
      maxDiscount: String(c.maxDiscount), planScope: c.planScope, startsAt: toLocalInput(c.startsAt), expiresAt: toLocalInput(c.expiresAt),
      maxUses: String(c.maxUses), perUserLimit: String(c.perUserLimit), isActive: c.isActive,
    });
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const generate = () => {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    set('code', 'CBT' + Array.from(crypto.getRandomValues(new Uint8Array(6))).map(b => abc[b % 32]).join(''));
  };

  const showUses = async (c: Coupon) => {
    if (uses?.id === c.id) { setUses(null); return; }
    setUses({ id: c.id, rows: null });
    try {
      const res = await fetch(`${api}?uses=${c.id}`, { cache: 'no-store', headers: { Accept: 'application/json' } });
      const j = (await res.json()) as { ok?: boolean; error?: string; redemptions?: Use[] };
      if (!j.ok) throw new Error(j.error || 'Could not load uses.');
      setUses(u => (u?.id === c.id ? { id: c.id, rows: j.redemptions || [] } : u));
    } catch (e) {
      setUses(null);
      setError(e instanceof Error ? e.message : 'Could not load uses.');
    }
  };

  const editing = editId ? list?.find(c => c.id === editId) : undefined;
  const codeLocked = Boolean(editing && editing.usedTotal > 0);

  return (
    <div className="cbt-coupons">
      <div className="admin-card">
        <div className="admin-card-header">
          <div>
            <h2>🎟️ {editId ? `Edit Coupon ${editing?.code || ''}` : 'Create Coupon'}</h2>
            <div className="cp-sub">Students enter the coupon on the checkout page, after choosing a Pro Pass plan. Dates are in Indian time.</div>
          </div>
        </div>
        {error && <div className="cp-err" role="alert">⚠️ {error}</div>}
        {toast && <div className="cp-ok" role="status">{toast}</div>}

        <form ref={formRef} onSubmit={submit} className="cp-form">
          <div className="form-group">
            <label htmlFor="cp-code">Coupon code *</label>
            <div className="cp-inline">
              <input id="cp-code" className="form-control" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_\-]+" title="Letters, numbers, - or _"
                value={f.code} disabled={codeLocked} onChange={e => set('code', e.target.value.toUpperCase())} placeholder="SAVE20" />
              {!codeLocked && <button type="button" className="btn btn-secondary btn-sm" onClick={generate}>Generate</button>}
            </div>
            {codeLocked && <small>Already used, so the code cannot be changed.</small>}
          </div>
          <div className="form-group">
            <label htmlFor="cp-type">Discount type *</label>
            <select id="cp-type" className="form-control" value={f.discountType} onChange={e => set('discountType', e.target.value)}>
              <option value="percent">Percent (%)</option>
              <option value="flat">Fixed amount (₹)</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="cp-value">{f.discountType === 'percent' ? 'Discount % *' : 'Discount ₹ *'}</label>
            <input id="cp-value" type="number" className="form-control" required min={1} max={f.discountType === 'percent' ? 100 : 100000} step={1}
              value={f.discountValue} onChange={e => set('discountValue', e.target.value)} />
          </div>
          {f.discountType === 'percent' && (
            <div className="form-group">
              <label htmlFor="cp-max">Maximum discount ₹</label>
              <input id="cp-max" type="number" className="form-control" min={0} step={1} value={f.maxDiscount} onChange={e => set('maxDiscount', e.target.value)} />
              <small>0 = no maximum</small>
            </div>
          )}
          <div className="form-group">
            <label htmlFor="cp-plan">Valid for</label>
            <select id="cp-plan" className="form-control" value={f.planScope} onChange={e => set('planScope', e.target.value)}>
              <option value="all">All Pro plans</option>
              <option value="pro_quarterly">Quarterly only</option>
              <option value="pro_annual">Annual only</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="cp-uses">Total usage limit</label>
            <input id="cp-uses" type="number" className="form-control" min={0} step={1} value={f.maxUses} onChange={e => set('maxUses', e.target.value)} />
            <small>0 = unlimited</small>
          </div>
          <div className="form-group">
            <label htmlFor="cp-peruser">Limit per user</label>
            <input id="cp-peruser" type="number" className="form-control" min={0} step={1} value={f.perUserLimit} onChange={e => set('perUserLimit', e.target.value)} />
            <small>0 = unlimited</small>
          </div>
          <div className="form-group">
            <label htmlFor="cp-start">Starts at</label>
            <input id="cp-start" type="datetime-local" className="form-control" value={f.startsAt} onChange={e => set('startsAt', e.target.value)} />
            <small>Empty = starts now</small>
          </div>
          <div className="form-group">
            <label htmlFor="cp-end">Expires at</label>
            <input id="cp-end" type="datetime-local" className="form-control" value={f.expiresAt} onChange={e => set('expiresAt', e.target.value)} />
            <small>Empty = never expires</small>
          </div>
          <div className="form-group cp-wide">
            <label htmlFor="cp-desc">Description (students see this)</label>
            <input id="cp-desc" className="form-control" maxLength={160} value={f.description} onChange={e => set('description', e.target.value)} placeholder="New Year offer" />
          </div>
          <div className="cp-actions cp-wide">
            <label className="cp-check"><input type="checkbox" checked={f.isActive} onChange={e => set('isActive', e.target.checked)} /> Active</label>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : editId ? '💾 Save Changes' : '➕ Create Coupon'}</button>
            {editId && <button type="button" className="btn btn-secondary" onClick={reset}>Cancel</button>}
          </div>
        </form>
      </div>

      <div className="admin-card">
        <div className="admin-card-header"><h2>All Coupons{list ? ` (${list.length})` : ''}</h2></div>
        {!list && !error && <div className="cp-empty">Loading…</div>}
        {list?.length === 0 && <div className="cp-empty">No coupons yet. Create your first coupon above.</div>}
        {list?.map(c => {
          const [cls, label] = statusOf(c);
          return (
            <article key={c.id} className="cp-item" data-code={c.code}>
              <div className="cp-head">
                <code className="cp-code">{c.code}</code>
                <span className={`cp-pill ${cls}`}>{label}</span>
                <strong>
                  {c.discountType === 'percent' ? `${c.discountValue}% off${c.maxDiscount ? ` (max ₹${c.maxDiscount})` : ''}` : `₹${c.discountValue} off`}
                </strong>
                <span className="cp-dim">{PLAN[c.planScope]}</span>
              </div>
              {c.description && <div className="cp-dim">{c.description}</div>}
              <div className="cp-meta">
                <span>Used: <strong>{c.usedTotal}{c.maxUses ? ` / ${c.maxUses}` : ''}</strong></span>
                <span>Per user: {c.perUserLimit || 'unlimited'}</span>
                <span>Discount given: ₹{c.discountGiven}</span>
                {c.startsAt && <span>From: {ist(c.startsAt)}</span>}
                <span>Expires: {c.expiresAt ? ist(c.expiresAt) : 'never'}</span>
              </div>
              <div className="cp-btns">
                <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => edit(c)}>✏️ Edit</button>
                <button type="button" className="btn btn-secondary btn-sm" disabled={busy}
                  onClick={() => send({ action: 'toggle', id: c.id, isActive: !c.isActive }, c.isActive ? `${c.code} turned off` : `${c.code} turned on`)}>
                  {c.isActive ? '⏸ Turn off' : '▶ Turn on'}
                </button>
                {c.usedTotal > 0
                  ? <button type="button" className="btn btn-secondary btn-sm" onClick={() => showUses(c)}>👥 {uses?.id === c.id ? 'Hide uses' : 'View uses'}</button>
                  : <button type="button" className="btn btn-danger btn-sm" disabled={busy}
                      onClick={() => { if (confirm(`Delete coupon ${c.code}?`)) { if (editId === c.id) reset(); void send({ action: 'delete', id: c.id }, `${c.code} deleted`); } }}>🗑️ Delete</button>}
              </div>
              {uses?.id === c.id && (
                <ul className="cp-uses">
                  {!uses.rows && <li>Loading…</li>}
                  {uses.rows?.map(u => (
                    <li key={u.id}>
                      <strong>{u.userName}</strong> {u.userEmail} • {PLAN[u.planCode] || u.planCode} • ₹{u.originalAmount} → ₹{u.finalAmount} • {u.referenceId} • {ist(u.createdAt)}
                    </li>
                  ))}
                </ul>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
