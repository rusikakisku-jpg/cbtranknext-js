import type { Metadata } from 'next';
import './typing.css';
import TypingNoAdsGuard from './_components/TypingNoAdsGuard';
import TypingShell from './_components/TypingShell';

export const metadata: Metadata = {
  title: {
    default: 'Online Typing Test for Govt Exams (English & Hindi) | CBTRank Typing',
    template: '%s | CBTRank Typing',
  },
  description:
    'Free online typing exam simulator for SSC CHSL, CGL DEST, RRB NTPC, UPSSSC Junior Assistant, UP Police, UPPSC RO/ARO, High Court & Odisha OSSC with English and Hindi Mangal Inscript/Remington support.',
};

export default function TypingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        id="cbt-typing-no-ads"
        dangerouslySetInnerHTML={{
          __html:
            "window.__cbtAdsChecked=true;window.__cbtAdsOff=true;document.documentElement.dataset.cbtAds='off';(window.adsbygoogle=window.adsbygoogle||[]).pauseAdRequests=1;",
        }}
      />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600;700&display=swap"
        precedence="default"
      />
      <TypingNoAdsGuard />
      <TypingShell>{children}</TypingShell>
    </>
  );
}
