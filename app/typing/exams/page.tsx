import type { Metadata } from 'next';
import TypingAdSlot from '../_components/TypingAdSlot';
import TypingExamsDirectory from '../_components/TypingExamsDirectory';

export const metadata: Metadata = {
  title: 'All India Govt Typing Exams — Central & State Simulators',
  description:
    'Browse 29 All-India Central & State government typing tests: SSC CHSL, CGL DEST, RRB NTPC, DSSSB, KVS, CAPF, EPFO, Supreme Court JCA, UPSSSC, UP Police, BSSC, RSMSSB, MP CPCT & Odisha OSSC.',
  alternates: {
    canonical: 'https://cbtrank.com/typing/exams',
  },
};

export default function TypingExamsPage() {
  return (
    <>
      <TypingExamsDirectory />
      <TypingAdSlot placement="blog_list" format="horizontal" />
    </>
  );
}
