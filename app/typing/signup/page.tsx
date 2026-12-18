import type { Metadata } from 'next';
import AuthFormClient from '../_components/AuthFormClient';

export const metadata: Metadata = {
  title: 'Sign Up — CBTRank Typing Platform',
  description: 'Create a free CBTRank Typing Platform account to track SSC, RRB & High Court typing speed and unlock Pro Pass preview.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function TypingSignupPage() {
  return <AuthFormClient mode="signup" />;
}
