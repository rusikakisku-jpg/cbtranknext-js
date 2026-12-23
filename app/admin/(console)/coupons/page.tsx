import CouponsManager from '../../_components/CouponsManager';
import { requireAdmin } from '../../_lib/auth';
import { getAdminBases } from '../../_lib/host';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function AdminCouponsPage() {
  await requireAdmin();
  const { base } = await getAdminBases();
  return <CouponsManager base={base} />;
}
