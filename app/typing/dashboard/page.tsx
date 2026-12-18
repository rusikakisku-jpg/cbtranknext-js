import type { Metadata } from 'next';
import DashboardClient from '../_components/DashboardClient';

export const metadata: Metadata = {
  title: 'Dashboard — CBTRank Typing Platform',
  description: 'Manage your CBTRank Typing Platform account, Free/Pro Pass preview tier, and saved exam WPM history.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function TypingDashboardPage() {
  return <DashboardClient />;
}
