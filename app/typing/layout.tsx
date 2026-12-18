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
    'All-India typing exam simulator for SSC CHSL, CGL DEST, RRB NTPC, DSSSB, KVS, CAPF, EPFO, Supreme Court JCA, UPSSSC, UP Police, BSSC, RSMSSB, MP CPCT & Odisha OSSC with English and Hindi Mangal Inscript/Remington support.',
};

export default function TypingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TypingNoAdsGuard />
      <TypingShell>{children}</TypingShell>
    </>
  );
}
