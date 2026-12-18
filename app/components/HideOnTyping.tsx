'use client';

import { usePathname } from 'next/navigation';

/** Hides main CBTRank navigation/footer/ad-chrome on standalone /typing routes. */
export default function HideOnTyping({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === '/typing' || pathname?.startsWith('/typing/')) {
    return null;
  }
  return <>{children}</>;
}
