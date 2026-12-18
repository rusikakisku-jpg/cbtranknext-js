import type { Metadata } from 'next';
import AuthFormClient from '../_components/AuthFormClient';

export const metadata: Metadata = {
  title: 'Login — CBTRank Typing Platform',
  description: 'Login to your CBTRank Typing Platform dashboard to track WPM progress and manage your Free or Pro Pass preview.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function TypingLoginPage() {
  return <AuthFormClient mode="login" />;
}
