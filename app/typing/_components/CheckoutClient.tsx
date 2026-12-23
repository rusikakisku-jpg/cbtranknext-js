'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchTypingSession, setLocalTypingSession, type TypingTransactionRecord, type TypingUser } from '../_lib/auth';
import { applyTypingCoupon, purchaseWithCoupon, type AppliedCoupon } from '../_lib/coupon-client';
import CouponBox from './CouponBox';
import './typing-extra.css';

interface Plan { code: string; name: string; amount: number; days: number }
interface RazorpayResult { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }
interface RazorpayInstance { open: () => void; on: (e: string, cb: () => void) => void }
type RazorpayCtor = new (options: Record<string, unknown>) => RazorpayInstance;

const FEATURES = [
  'Everything included in Free Forever',
  'Unlocks Passage 3 (High Difficulty) across all 29 exams',
  '100% Ad-Free workspace across every page',
  'Complex punctuation, numeric & legal drills',
  'Dashboard speed trend & attempt history',
];

const METHODS = [
  { id: 'upi', label: 'UPI', note: 'Google Pay, PhonePe, Paytm and other UPI apps' },
  { id: 'card', label: 'Debit / Credit Card', note: 'Visa, Mastercard, RuPay' },
  { id: 'netbanking', label: 'Net Banking', note: 'All major Indian banks' },
  { id: 'wallet', label: 'Wallet', note: 'Supported mobile wallets' },
];

type CashfreeSdk = (o: { mode: string }) => {
  checkout: (o: { paymentSessionId: string; redirectTarget: string }) => Promise<{ error?: unknown; redirect?: boolean; paymentDetails?: unknown }>;
};

/** Loads a gateway's own script once and returns the global it defines. */
function loadGateway<T>(src: string, name: string): Promise<T> {
  const w = window as unknown as Record<string, T | undefined>;
  if (w[name]) return Promise.resolve(w[name] as T);
  return new Promise((resolve, reject) => {
    const fail = () => reject(new Error('Could not open the payment window. Check your internet or ad blocker and try again.'));
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => (w[name] ? resolve(w[name] as T) : fail());
    s.onerror = () => { s.remove(); fail(); };
    document.head.appendChild(s);
  });
}

async function payApi(body: Record<string, unknown>) {
  const res = await fetch('/api/typing/payments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || j.ok !== true) throw new Error(String(j.error || 'Something went wrong. Please try again.'));
  return j;
}

export default function CheckoutClient({ plans, initialPlan, initialCoupon, returnOrder }: { plans: Plan[]; initialPlan: string; initialCoupon: string; returnOrder: string }) {
  const [user, setUser] = useState<TypingUser | null | undefined>(undefined);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [gateway, setGateway] = useState('');
  const [planCode, setPlanCode] = useState(initialPlan);
  const [method, setMethod] = useState('upi');
  const [phone, setPhone] = useState('');
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'pending'>('idle');
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<TypingTransactionRecord | null>(null);
  const orderRef = useRef('');

  useEffect(() => {
    void fetchTypingSession().then(async u => {
      setUser(u);
      if (u && u.plan !== 'pro' && initialCoupon) {
        const r = await applyTypingCoupon(initialCoupon);
        if (r.ok) setCoupon(r.coupon);
        else setError(r.error);
      }
    });
    fetch('/api/typing/payments', { cache: 'no-store' })
      .then(r => r.json() as Promise<{ available?: boolean; gateway?: string }>)
      .then(j => { setAvailable(j.available === true); setGateway(j.gateway === 'cashfree' ? 'Cashfree' : 'Razorpay'); })
      .catch(() => setAvailable(false));
  }, [initialCoupon]);

  const plan = plans.find(p => p.code === planCode) || plans[0];
  const quote = coupon?.quotes.find(q => q.planCode === plan.code);
  const total = quote ? quote.finalAmount : plan.amount;

  const finish = useCallback((j: Record<string, unknown>) => {
    const u = j.user as TypingUser;
    setLocalTypingSession(u);
    setUser(u);
    setReceipt(j.transaction as TypingTransactionRecord);
    setState('idle');
    setError('');
  }, []);

  const confirmPayment = useCallback(async (body: Record<string, unknown>) => {
    setState('busy');
    try {
      const j = await payApi(body);
      if (j.paid) finish(j);
      else setState('pending');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not confirm the payment.');
      setState('pending');
    }
  }, [finish]);

  // Back from the bank or a full-page Cashfree payment: ?order_id=…
  const loggedIn = Boolean(user);
  useEffect(() => {
    if (!loggedIn || !returnOrder || orderRef.current) return;
    orderRef.current = returnOrder;
    void confirmPayment({ action: 'status', orderId: returnOrder });
  }, [loggedIn, returnOrder, confirmPayment]);

  const pay = async () => {
    if (state !== 'idle' || !user) return;
    if (total > 0 && !/^[6-9]\d{9}$/.test(phone)) {
      setError('Please enter your 10-digit mobile number.');
      document.getElementById('tp-pay-phone')?.focus();
      return;
    }
    setState('busy');
    setError('');
    try {
      if (coupon && quote && total === 0) {
        const r = await purchaseWithCoupon(plan.code, coupon.code, 0);
        if (!r.ok) throw new Error(r.error);
        finish({ user: r.user, transaction: r.transaction });
        return;
      }
      const o = await payApi({ action: 'create', planCode: plan.code, couponCode: quote ? coupon?.code : undefined, expectedAmount: total, phone, method });
      if (o.paid) { finish(o); return; }
      orderRef.current = String(o.orderId);
      if (o.gateway === 'cashfree') {
        const Cashfree = await loadGateway<CashfreeSdk>('https://sdk.cashfree.com/js/v3/cashfree.js', 'Cashfree');
        const result = await Cashfree({ mode: String(o.mode) }).checkout({ paymentSessionId: String(o.sessionId), redirectTarget: '_modal' });
        if (result?.redirect) return; // the page is leaving for the bank and comes back with ?order_id=
        // Never trust the popup's answer: ask our server, which asks Cashfree
        const s = await payApi({ action: 'status', orderId: o.orderId });
        if (s.paid) finish(s);
        else if (result?.error) { setState('idle'); setError('Payment was not completed. You can try again.'); }
        else setState('pending');
        return;
      }
      const Razorpay = await loadGateway<RazorpayCtor>('https://checkout.razorpay.com/v1/checkout.js', 'Razorpay');
      const rz = new Razorpay({
        key: o.keyId,
        order_id: o.orderId,
        amount: o.amount,
        currency: 'INR',
        name: 'CBTRank Typing',
        description: o.planName,
        prefill: { name: user.name, email: user.email, contact: `+91${phone}`, method },
        theme: { color: '#2563eb' },
        handler: (r: RazorpayResult) => {
          void confirmPayment({ action: 'verify', orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature });
        },
        modal: { ondismiss: () => { setState('idle'); setError('Payment was not completed. You can try again.'); } },
      });
      rz.open();
    } catch (e) {
      setState('idle');
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    }
  };

  const wrap = (children: React.ReactNode) => (
    <div className="tp-container" style={{ paddingTop: '32px', paddingBottom: '56px' }}>{children}</div>
  );

  if (user === undefined) return wrap(<p style={{ textAlign: 'center' }}>Loading checkout…</p>);

  if (receipt) {
    return wrap(
      <section className="tp-card tp-checkout-done" role="status">
        <h1>✓ Pro Pass is active</h1>
        <p>{receipt.planName} • ₹{receipt.amountInr}</p>
        <p>Reference ID: <strong>{receipt.referenceId}</strong></p>
        {receipt.validUntil && <p>Valid until {new Date(receipt.validUntil).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>}
        <div className="tp-checkout-links">
          <Link href="/typing/exams" className="tp-btn tp-btn-primary">Start Practice</Link>
          <Link href="/typing/dashboard" className="tp-btn tp-btn-outline">Open Dashboard</Link>
        </div>
      </section>
    );
  }

  if (user?.plan === 'pro') {
    return wrap(
      <section className="tp-card tp-checkout-done">
        <h1>Your Pro Pass is already active</h1>
        <div className="tp-checkout-links"><Link href="/typing/dashboard" className="tp-btn tp-btn-primary">Open Dashboard</Link></div>
      </section>
    );
  }

  const next = encodeURIComponent(`/typing/checkout?plan=${plan.code}${initialCoupon ? `&coupon=${encodeURIComponent(initialCoupon)}` : ''}`);
  const locked = state !== 'idle';

  return wrap(
    <>
      <div className={`tp-checkout${user ? ' two' : ''}`}>
        <h1 className="tp-checkout-title">Checkout</h1>
          <section className="tp-card tp-co-plan">
            <h2>Your plan</h2>
            {plans.map(p => (
              <label key={p.code} className={`tp-option${p.code === plan.code ? ' on' : ''}`}>
                <input type="radio" name="plan" checked={p.code === plan.code} disabled={locked} onChange={() => setPlanCode(p.code)} />
                <span>{p.name}</span>
                <strong>₹{p.amount}</strong>
              </label>
            ))}
            <h3 className="tp-plan-features">What you get in {plan.name}</h3>
            <ul className="tp-price-list">
              {[...FEATURES, `Valid for ${plan.days} days from activation`].map(f => (
                <li key={f} className="tp-price-item"><span className="tp-price-check">✓</span><span>{f}</span></li>
              ))}
            </ul>
          </section>

          {user && (
            <fieldset className="tp-coupon-lock" disabled={locked}>
              <CouponBox applied={coupon} onChange={c => { setCoupon(c); setError(''); }} />
            </fieldset>
          )}

          {user && total === 0 && (
            <section className="tp-card tp-co-method">
              <h2>Payment method</h2>
              <p style={{ margin: 0 }}>Your coupon covers the full price, so no payment is needed.</p>
            </section>
          )}

          {user && total > 0 && (
            <section className="tp-card tp-co-method">
              <h2>Payment method</h2>
              {METHODS.map(m => (
                <label key={m.id} className={`tp-option${m.id === method ? ' on' : ''}`}>
                  <input type="radio" name="method" checked={m.id === method} disabled={locked} onChange={() => setMethod(m.id)} />
                  <span>{m.label}<small>{m.note}</small></span>
                </label>
              ))}
              <label htmlFor="tp-pay-phone" className="tp-pay-phone">Mobile number</label>
              <input id="tp-pay-phone" className="tp-input" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} disabled={locked}
                placeholder="10-digit mobile number" value={phone} onChange={e => { setPhone(e.target.value.replace(/\D/g, '')); setError(''); }} />
              <p className="tp-checkout-note">The payment provider{gateway && ` (${gateway})`} needs it for payment updates. We do not save it.</p>
            </section>
          )}

        <section className="tp-card tp-co-sum">
          <h2>Order summary</h2>
          <div className="tp-sum"><span>{plan.name}</span><span>₹{plan.amount}</span></div>
          {quote && <div className="tp-sum save"><span>Coupon {coupon?.code}</span><span>−₹{quote.discountAmount}</span></div>}
          {coupon && !quote && <p className="tp-coupon-price">{coupon.code} does not apply to this plan</p>}
          <div className="tp-sum total"><span>Total</span><span>₹{total}</span></div>

          {error && <div className="tp-alert-err" role="alert">{error}</div>}

          {!user ? (
            <>
              <p>Please login to continue. Your plan stays selected.</p>
              <Link href={`/typing/login?next=${next}`} className="tp-btn tp-btn-primary tp-pay">Login to continue</Link>
              <Link href={`/typing/signup?next=${next}`} className="tp-btn tp-btn-outline tp-pay">Create account</Link>
            </>
          ) : state === 'pending' ? (
            <>
              <div className="tp-alert-ok" role="status">We are waiting for payment confirmation. If money was deducted, please do not pay again.</div>
              <button type="button" className="tp-btn tp-btn-primary tp-pay" onClick={() => { setError(''); void confirmPayment({ action: 'status', orderId: orderRef.current }); }}>
                Check payment status
              </button>
              <button type="button" className="tp-btn tp-btn-outline tp-pay" onClick={() => { setError(''); setState('idle'); }}>
                Money not deducted? Try again
              </button>
            </>
          ) : available === false && total > 0 ? (
            <div className="tp-alert-err" role="status" style={{ marginBottom: 0 }}>
              Online payment is not available right now. Please try again later or <Link href="/typing/contact">contact us</Link>.
            </div>
          ) : (
            <button type="button" className="tp-btn tp-btn-primary tp-pay" disabled={locked || (available === null && total > 0)} onClick={pay}>
              {state === 'busy' ? 'Please wait…' : total > 0 ? `Pay ₹${total}` : 'Activate Pro Pass'}
            </button>
          )}
          <p className="tp-checkout-note">
            Pro Pass does not renew automatically. By continuing you agree to our <Link href="/typing/terms">Terms</Link> and{' '}
            <Link href="/typing/refund-policy">Refund Policy</Link>.
          </p>
        </section>
      </div>
    </>
  );
}
