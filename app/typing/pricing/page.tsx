import type { Metadata } from 'next';
import PricingClient from '../_components/PricingClient';

export const metadata: Metadata = {
  title: 'Pricing & Pro Pass — CBTRank Typing Platform',
  description:
    'Freemium plans for CBTRank Typing Platform: Free Forever access to all 13 SSC, RRB, DSSSB & High Court typing tests (Passage 1 & 2) plus Pro Pass for High-Difficulty Passage 3 and analytics.',
  alternates: {
    canonical: 'https://cbtrank.com/typing/pricing',
  },
  openGraph: {
    title: 'Pricing & Pro Pass — CBTRank Typing Platform',
    description:
      'Practice SSC CGL, CHSL, NTPC, DSSSB & Court typing tests free forever, or unlock Pro Pass Passage 3 sets and advanced analytics.',
    url: 'https://cbtrank.com/typing/pricing',
    type: 'website',
  },
};

export default function TypingPricingPage() {
  return <PricingClient />;
}
