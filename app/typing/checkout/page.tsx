import type { Metadata } from 'next';
import CheckoutClient from '../_components/CheckoutClient';
import { PLAN_CATALOG } from '../_lib/plans';

export const runtime = 'edge';

export const metadata: Metadata = {
  title: 'Checkout — Pro Pass',
  description: 'Review your Pro Pass order and choose a payment method.',
  robots: { index: false, follow: false },
};

export default async function TypingCheckoutPage({ searchParams }: { searchParams: Promise<{ plan?: string; coupon?: string; order_id?: string }> }) {
  const sp = await searchParams;
  const plans = (['pro_quarterly', 'pro_annual'] as const).map(code => ({ code, name: PLAN_CATALOG[code].name, amount: PLAN_CATALOG[code].amountInr, days: PLAN_CATALOG[code].daysValid }));
  return (
    <CheckoutClient
      plans={plans}
      initialPlan={sp.plan === 'pro_annual' ? 'pro_annual' : 'pro_quarterly'}
      initialCoupon={typeof sp.coupon === 'string' ? sp.coupon.slice(0, 24) : ''}
      returnOrder={typeof sp.order_id === 'string' && /^[\w-]{5,60}$/.test(sp.order_id) ? sp.order_id : ''}
    />
  );
}
