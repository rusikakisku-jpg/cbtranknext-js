import AdminShell from '../_components/AdminShell';
import { requireAdmin } from '../_lib/auth';
import { getAdminBases } from '../_lib/host';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

/**
 * Logged-in console layout: the sidebar/topbar shell renders once and stays
 * mounted while you move between pages (only the content area changes).
 * Every page below still calls requireAdmin() itself as well.
 */
export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const { base, pub } = await getAdminBases();
  return <AdminShell base={base} pub={pub}>{children}</AdminShell>;
}
