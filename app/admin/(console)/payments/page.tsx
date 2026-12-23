import PaymentsManager from '../../_components/PaymentsManager';
import { requireAdmin } from '../../_lib/auth';
import { getAdminBases } from '../../_lib/host';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function AdminPaymentsPage() {
  await requireAdmin();
  const { base } = await getAdminBases();
  return <PaymentsManager base={base} />;
}
