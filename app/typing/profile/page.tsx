import type { Metadata } from 'next';
import ProfileClient from '../_components/ProfileClient';

export const metadata: Metadata = {
  title: 'Profile — CBTRank Typing Platform',
  description: 'Manage your student profile, target WPM goal, and subscription billing history.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function TypingProfilePage() {
  return <ProfileClient />;
}
