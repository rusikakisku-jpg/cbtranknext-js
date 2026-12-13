import { notFound } from 'next/navigation';

export const runtime = 'edge';

/** Any unknown admin URL (and any public page requested on setup.cbtrank.com) → admin 404. */
export default function AdminMissing() {
  notFound();
}
