import RecalcRunner from '../../_components/RecalcRunner';
import { requireAdmin } from '../../_lib/auth';
import { getAdminBases } from '../../_lib/host';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function AdminRecalcPage() {
  await requireAdmin();
  const { base } = await getAdminBases();
  return <RecalcRunner base={base} />;
}
