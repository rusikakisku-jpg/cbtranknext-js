import type { Metadata } from 'next';
import Link from 'next/link';
import TypingPolicyPage, { SupportEmail } from '../_components/TypingPolicyPage';

export const metadata: Metadata = {
  title: 'Privacy Policy — CBTRank Typing Platform',
  description:
    'Privacy Policy for CBTRank Typing Platform: what account, test, order and cookie data we collect, why we use it, who processes it and how to delete it.',
  alternates: {
    canonical: 'https://cbtrank.com/typing/privacy-policy',
  },
};

export default function TypingPrivacyPolicyPage() {
  return (
    <TypingPolicyPage eyebrow="Privacy Policy" title="Privacy Policy — CBTRank Typing Platform">
      <p>
        This policy explains what CBTRank Typing Platform (<code>cbtrank.com/typing</code>) collects, why, and the choices you have.
      </p>

      <h2>1. Information we collect</h2>
      <div className="tp-policy-scroll">
        <table className="tp-table">
          <thead><tr><th>Information</th><th>Why we need it</th></tr></thead>
          <tbody>
            <tr><td>Name, email and password</td><td>To create your account, confirm your email and sign you in. Passwords are stored only as a salted hash, never as plain text.</td></tr>
            <tr><td>Target exam and daily goal</td><td>To personalise your dashboard (optional).</td></tr>
            <tr><td>Test results of signed-in users (speed, accuracy, mistakes, date)</td><td>To show your history and progress.</td></tr>
            <tr><td>Plan orders and coupon use</td><td>To activate your plan, show receipts, apply coupon limits and handle refunds.</td></tr>
            <tr><td>Contact form messages, country, browser name and a one-way hash of your IP address</td><td>To reply to you and stop spam.</td></tr>
            <tr><td>Usage data collected by analytics and hosting services</td><td>To keep the site secure and improve it.</td></tr>
          </tbody>
        </table>
      </div>
      <p>We do not ask for or store your card number, UPI PIN or bank password.</p>

      <h2>2. What stays in your browser</h2>
      <ul>
        <li>The text you type during a test is checked in your browser. We save only the result, not your keystrokes.</li>
        <li>Your browser&apos;s local storage keeps recent test results (<code>cbt_typing_history_v1</code>) and a copy of your basic profile (<code>cbt_typing_session_v1</code>) so pages load quickly.</li>
      </ul>

      <h2>3. Cookies and advertising</h2>
      <ul>
        <li><strong>Sign-in cookie:</strong> <code>cbt_typing_session</code> keeps you signed in for up to 30 days. It is required for accounts to work.</li>
        <li><strong>Analytics:</strong> we use Google Analytics to understand how the site is used.</li>
        <li><strong>Advertising:</strong> free pages may show Google AdSense ads. Google and its partners may use cookies to show ads based on your visits to this and other websites. You can turn off personalised ads in <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ads Settings</a>. Pro Pass pages are ad-free.</li>
      </ul>
      <p>You can block or delete cookies in your browser settings, but you will then be signed out.</p>

      <h2>4. Who we share information with</h2>
      <p>We do not sell your personal information. We use these service providers to run the platform:</p>
      <ul>
        <li><strong>Cloudflare</strong> — hosting, database, security and account emails;</li>
        <li><strong>Google</strong> — analytics, advertising and web fonts;</li>
        <li><strong>A payment provider</strong> — only if you make an online payment. It processes your payment details under its own privacy policy.</li>
      </ul>
      <p>We may also share information when the law requires it. These providers may process data outside India.</p>

      <h2>5. How long we keep it</h2>
      <p>
        We keep account data while your account exists. You can clear your test history from the Dashboard at any time. After an account is deleted, we may keep order records for as long as tax or other laws require.
      </p>

      <h2>6. Your choices and rights</h2>
      <ul>
        <li>See and correct your details on your <Link href="/typing/profile">Profile page</Link>.</li>
        <li>Ask for a copy of your data, for correction, or for deletion of your account by emailing us from your registered email address.</li>
        <li>Withdraw your consent by asking us to delete your account.</li>
      </ul>

      <h2>7. Children</h2>
      <p>If you are under 18, please use an account only with the consent of a parent or guardian. If a child has given us data without consent, contact us and we will delete it.</p>

      <h2>8. Security</h2>
      <p>We use HTTPS, hashed passwords and restricted database access. No online service can promise complete security, so please use a strong password that you do not use elsewhere.</p>

      <h2>9. Privacy questions and complaints</h2>
      <p>
        Email <SupportEmail /> or use our <Link href="/typing/contact">Contact page</Link>. Other parts of the CBTRank website follow the <a href="https://cbtrank.com/privacy-policy">main CBTRank Privacy Policy</a>. If we change this policy, we will update the date at the top of this page.
      </p>
    </TypingPolicyPage>
  );
}
