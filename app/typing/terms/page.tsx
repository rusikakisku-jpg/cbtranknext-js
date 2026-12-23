import type { Metadata } from 'next';
import Link from 'next/link';
import TypingPolicyPage, { SupportEmail } from '../_components/TypingPolicyPage';

export const metadata: Metadata = {
  title: 'Terms of Use — CBTRank Typing Platform',
  description:
    'Terms of Use for CBTRank Typing Platform: accounts, Free and Pro Pass plans, prices, coupon codes, refunds, acceptable use and exam simulation limits.',
  alternates: {
    canonical: 'https://cbtrank.com/typing/terms',
  },
};

export default function TypingTermsPage() {
  return (
    <TypingPolicyPage eyebrow="Terms of Use" title="Terms &amp; Conditions — CBTRank Typing Platform">
      <p>
        These terms apply to CBTRank Typing Platform (<code>cbtrank.com/typing</code>), operated by CBTRank (&quot;we&quot;, &quot;us&quot;). By using the platform or creating an account, you agree to them. If you do not agree, please do not use the platform.
      </p>

      <h2>1. What we provide</h2>
      <ul>
        <li><strong>Free Forever:</strong> Passage 1 and Passage 2 of every listed exam preset, for personal exam preparation. Free pages may show ads.</li>
        <li><strong>Pro Pass:</strong> Passage 3 (High-Difficulty) sets and an ad-free workspace, for the period shown on the <Link href="/typing/pricing">Pricing page</Link>.</li>
      </ul>

      <h2>2. Your account</h2>
      <ul>
        <li>Give correct details and confirm your email address. An account is for one person only.</li>
        <li>Keep your password private. You are responsible for activity on your account.</li>
        <li>If you are under 18, use the platform and buy a plan only with the consent of a parent or guardian.</li>
      </ul>

      <h2>3. Plans, prices and payment</h2>
      <ul>
        <li>Prices are in Indian Rupees (₹). The price shown when you confirm your order is the price of that order.</li>
        <li>Pro Pass is a one-time purchase for a fixed period. It does not renew automatically, and we do not charge you again without a new order.</li>
        <li>Orders marked &quot;Preview Checkout (Trial)&quot; in your transaction history were activated without an online payment. No money was collected for them.</li>
        <li>We may change prices or plan features for future orders. A change does not reduce the period you have already bought.</li>
      </ul>

      <h2>4. Coupon codes</h2>
      <ul>
        <li>A coupon must be applied on the checkout page before you confirm the order. It cannot be added to an order later.</li>
        <li>Each coupon can have its own expiry date, eligible plans, usage limit and per-user limit. Only one coupon can be used per order.</li>
        <li>Coupons have no cash value and cannot be exchanged for money. We may stop a coupon at any time; orders already completed are not affected.</li>
        <li>We may cancel an order where a coupon was misused, for example through multiple accounts.</li>
      </ul>

      <h2>5. Refunds and delivery</h2>
      <p>
        Refunds follow our <Link href="/typing/refund-policy">Refund &amp; Cancellation Policy</Link>. Pro Pass is a digital service and is activated as described in our <Link href="/typing/delivery-policy">Delivery Policy</Link>.
      </p>

      <h2>6. Practice results are not official results</h2>
      <p>
        WPM formulas, error margins and keyboard layouts are built for realistic practice. Qualifying rules are decided only by the official exam agency. We do not guarantee selection or any score in a real exam. See our <Link href="/typing/disclaimer">Disclaimer</Link>.
      </p>

      <h2>7. Acceptable use</h2>
      <p>You must not:</p>
      <ul>
        <li>copy, scrape, resell or republish our passages, code or content;</li>
        <li>share a Pro Pass account, or try to get paid features without a valid plan;</li>
        <li>attack, overload or interfere with the platform or other users.</li>
      </ul>
      <p>We may suspend an account that breaks these rules.</p>

      <h2>8. Content ownership</h2>
      <p>
        The platform design, software and original practice content belong to CBTRank. Exam and organisation names belong to their owners and are used only to identify the exam pattern.
      </p>

      <h2>9. Availability and liability</h2>
      <p>
        We work to keep the platform available, but it may sometimes be interrupted for maintenance or technical reasons. To the extent the law allows, our total liability for a paid plan is limited to the amount you paid for that plan. Nothing here removes rights you have under Indian consumer law.
      </p>

      <h2>10. Governing law</h2>
      <p>These terms are governed by the laws of India, and disputes are subject to the competent courts in India.</p>

      <h2>11. Changes and contact</h2>
      <p>
        We may update these terms and will change the date at the top of this page. Questions? Email <SupportEmail /> or use our <Link href="/typing/contact">Contact page</Link>.
      </p>
    </TypingPolicyPage>
  );
}
