import type { Metadata } from 'next';
import AuthFormClient from '../_components/AuthFormClient';

export const metadata: Metadata = {
  title: 'Forgot Your Password — CBTRank Typing Platform',
  description: 'Reset your CBTRank Typing Platform password after verifying your registered email address.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function TypingResetPasswordPage() {
  return <AuthFormClient mode="reset" />;
}
