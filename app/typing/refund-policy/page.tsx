import type { Metadata } from 'next';
import Link from 'next/link';
import TypingPolicyPage, { SupportEmail } from '../_components/TypingPolicyPage';

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy — CBTRank Typing Platform',
  description:
    'Refund and cancellation policy for CBTRank Typing Pro Pass: who can get a refund, the 7-day window, coupon orders, how to request and refund time.',
  alternates: {
    canonical: 'https://cbtrank.com/typing/refund-policy',
  },
};

export default function TypingRefundPolicyPage() {
  return (
    <TypingPolicyPage eyebrow="Refund Policy" title="Refund &amp; Cancellation Policy">
      <p>
        This policy covers Pro Pass purchases on CBTRank Typing Platform (<code>cbtrank.com/typing</code>). You can use Passage 1 and Passage 2 free before buying, so please try the platform first.
      </p>

      <h2>1. When you get a refund</h2>
      <p>Contact us within <strong>7 days</strong> of payment. We refund the amount you paid if:</p>
      <ul>
        <li>you were charged more than once for the same order;</li>
        <li>money was deducted but Pro Pass was not activated, and we could not activate it;</li>
        <li>a technical fault on our side stops you from using Pro Pass features and we cannot fix it within a reasonable time;</li>
        <li>you bought the plan by mistake and have not used any Pro feature.</li>
      </ul>

      <h2>2. When a refund is not available</h2>
      <ul>
        <li>You changed your mind after using Pro features such as Passage 3.</li>
        <li>The request is made more than 7 days after payment, except for duplicate or failed-activation charges.</li>
        <li>An exam was postponed, cancelled or changed its rules, or you did not qualify.</li>
        <li>The problem is with your own device, browser or internet connection.</li>
        <li>The account was suspended for breaking our <Link href="/typing/terms">Terms of Use</Link>.</li>
      </ul>

      <h2>3. Orders with a coupon</h2>
      <p>
        We refund only the amount you actually paid after the discount. The coupon value is not paid in cash, and a used coupon may not be issued again. Orders of ₹0 and preview (trial) activations have nothing to refund.
      </p>

      <h2>4. Cancellation</h2>
      <p>
        Pro Pass does not renew automatically, so there is no subscription to cancel. You may switch to the Free plan at any time. Switching does not create a refund for the remaining days.
      </p>

      <h2>5. How to request a refund</h2>
      <ol>
        <li>Email <SupportEmail /> from your registered email address, or use the <Link href="/typing/contact">Contact form</Link> and choose &quot;Refund request&quot;.</li>
        <li>Include the <strong>Reference ID</strong> from Dashboard → Transactions, the payment date and the reason.</li>
        <li>Never send your card number, UPI PIN, OTP or password.</li>
      </ol>

      <h2>6. Refund time</h2>
      <p>
        We usually reply within 24–48 hours. An approved refund is sent to the original payment method, normally within <strong>5–7 working days</strong>. Your bank may take a little longer to show it. Pro Pass ends when the refund is approved.
      </p>
    </TypingPolicyPage>
  );
}
