import type { Metadata } from 'next';
import PurchaseHistoryClient from '../_components/PurchaseHistoryClient';

export const metadata: Metadata = {
  title: 'Purchase History — CBTRank Typing Platform',
  description: 'View all your typing plan purchases, completed payments, and failed or incomplete orders.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function TypingPurchasesPage() {
  return <PurchaseHistoryClient />;
}
