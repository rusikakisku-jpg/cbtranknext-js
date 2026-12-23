import TypingUsers from '../../_components/TypingUsers';
import { requireAdmin } from '../../_lib/auth';
import { getAdminBases } from '../../_lib/host';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  await requireAdmin();
  const { base } = await getAdminBases();
  return <TypingUsers base={base} />;
}
