import type { Metadata } from 'next';
import Link from 'next/link';
import TypingPolicyPage, { SupportEmail } from '../_components/TypingPolicyPage';

export const metadata: Metadata = {
  title: 'Delivery Policy — CBTRank Typing Platform',
  description:
    'How CBTRank Typing Pro Pass is delivered: online activation on your account, no physical shipping, and what to do if your plan is not active.',
  alternates: {
    canonical: 'https://cbtrank.com/typing/delivery-policy',
  },
};

export default function TypingDeliveryPolicyPage() {
  return (
    <TypingPolicyPage eyebrow="Delivery Policy" title="Delivery Policy (Digital Service)">
      <p>
        CBTRank Typing Platform sells only a digital service. <strong>Nothing is shipped to your address</strong>, and there are no delivery charges.
      </p>

      <h2>1. How Pro Pass is delivered</h2>
      <ul>
        <li>Pro Pass is activated on the account you used to place the order, normally right after the order is confirmed.</li>
        <li>You can use it in any modern browser by signing in to the same account.</li>
        <li>Your plan, Reference ID and validity date appear in <Link href="/typing/dashboard">Dashboard</Link> → Transactions.</li>
      </ul>

      <h2>2. If Pro Pass is not active</h2>
      <ol>
        <li>Refresh the page, or sign out and sign in again.</li>
        <li>Check that you are using the same email address as the order.</li>
        <li>If it is still not active, email <SupportEmail /> or use the <Link href="/typing/contact">Contact form</Link> with your Reference ID or payment details. We usually reply within 24–48 hours.</li>
      </ol>
      <p>If we cannot activate your plan, you get a refund under our <Link href="/typing/refund-policy">Refund &amp; Cancellation Policy</Link>.</p>
    </TypingPolicyPage>
  );
}
