import ResultsManager from '../../_components/ResultsManager';
import { requireAdmin } from '../../_lib/auth';
import { getAdminBases } from '../../_lib/host';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function AdminResultsPage() {
  await requireAdmin();
  const { base } = await getAdminBases();

  return <ResultsManager base={base} />;
}
