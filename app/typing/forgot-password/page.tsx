import type { Metadata } from 'next';
import AuthFormClient from '../_components/AuthFormClient';

export const metadata: Metadata = {
  title: 'Forgot Your Password — CBTRank Typing Platform',
  description: 'Verify your registered email address to securely reset your CBTRank Typing Platform password.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function TypingForgotPasswordPage() {
  return <AuthFormClient mode="reset" />;
}
