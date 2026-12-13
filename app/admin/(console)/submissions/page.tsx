import SubmissionsExplorer from '../../_components/SubmissionsExplorer';
import { requireAdmin } from '../../_lib/auth';
import { getAdminBases } from '../../_lib/host';
import { listSubmissions, istDate, type SubmissionPage } from '../../_lib/submissions';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function AdminSubmissionsPage({ searchParams }: { searchParams: Promise<{ cat?: string; date?: string; search?: string; page?: string }> }) {
  await requireAdmin();
  const { base } = await getAdminBases();
  const sp = await searchParams;
  // default = Today (IST), like the worker; ?date=all → All Time
  const rawDate = (sp.date || '').trim();
  const date = rawDate === 'all' ? '' : rawDate === 'yesterday' ? istDate(-1) : (/^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : istDate(0));
  let initial: SubmissionPage | null = null; let error = '';
  try {
    initial = await listSubmissions({ category: sp.cat || 'VALID', date, search: sp.search || '', page: Number(sp.page || 1) });
  } catch (e) {
    const m = e instanceof Error ? e.message : 'Database error';
    error = /no such table/i.test(m) ? `Table not found in D1 (${m.replace(/^.*no such table:\s*/i, '')})` : m;
  }
  return <SubmissionsExplorer base={base} initial={initial} initialError={error} />;
}
