import MessagesInbox from '../../_components/MessagesInbox';
import { requireAdmin } from '../../_lib/auth';
import { getAdminBases } from '../../_lib/host';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export default async function AdminMessagesPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  await requireAdmin();
  const { base } = await getAdminBases();
  const sp = await searchParams;
  const focusId = parseInt(sp.id || '', 10);
  return <MessagesInbox base={base} focusId={Number.isFinite(focusId) && focusId > 0 ? focusId : undefined} />;
}
