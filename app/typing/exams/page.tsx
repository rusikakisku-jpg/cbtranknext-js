import type { Metadata } from 'next';
import TypingExamsDirectory from '../_components/TypingExamsDirectory';

export const metadata: Metadata = {
  title: 'All Exams — Online Typing Simulators for Govt Recruitment',
  description:
    'Browse all online government typing test simulators for SSC CHSL, CGL DEST, RRB NTPC, UPSSSC Junior Assistant, UP Police, UPPSC RO/ARO, High Court & Odisha OSSC.',
  alternates: {
    canonical: 'https://cbtrank.com/typing/exams',
  },
};

export default function TypingExamsPage() {
  return <TypingExamsDirectory />;
}
