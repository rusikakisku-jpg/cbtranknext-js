import AdminShell from '../_components/AdminShell';
import { requireAdmin } from '../_lib/auth';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

/**
 * Logged-in console layout: the sidebar/topbar shell renders once and stays
 * mounted while you move between pages (only the content area changes).
 * Every page below still calls requireAdmin() itself as well.
 */
export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <AdminShell>{children}</AdminShell>;
}
