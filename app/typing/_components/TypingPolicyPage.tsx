import './typing-extra.css';

export const TYPING_SUPPORT_EMAIL = 'contact.cbtrank@gmail.com';
export const TYPING_POLICY_UPDATED = '23 December 2026';

export function SupportEmail() {
  return <a href={`mailto:${TYPING_SUPPORT_EMAIL}`}>{TYPING_SUPPORT_EMAIL}</a>;
}

/** Shared frame for /typing policy pages. */
export default function TypingPolicyPage({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <div className="tp-container" style={{ paddingTop: '28px', paddingBottom: '44px' }}>
      <article className="tp-card tp-prose tp-policy">
        <span className="tp-eyebrow">{eyebrow}</span>
        <h1 style={{ marginTop: '10px' }}>{title}</h1>
        <p>Last updated: {TYPING_POLICY_UPDATED}</p>
        {children}
      </article>
    </div>
  );
}
