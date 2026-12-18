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
      <TypingNoAdsGuard />
      <TypingShell>{children}</TypingShell>
    </>
  );
}
