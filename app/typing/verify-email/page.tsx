import type { Metadata } from 'next';
import VerifyEmailClient from '../_components/VerifyEmailClient';

export const metadata: Metadata = {
  title: 'Verify Email — CBTRank Typing Platform',
  description: 'Confirm your email address for CBTRank Typing Platform.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function TypingVerifyEmailPage() {
  return <VerifyEmailClient />;
}
