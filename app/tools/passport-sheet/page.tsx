import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import PassportSheetClient from './PassportSheetClient';

export const metadata: Metadata = {
  title: 'Passport Photo Sheet Maker (A4, 4x6, 5x7) — Free Print Grid',
  description:
    'Create studio-quality printable passport photo sheets (A4, 4x6, 5x7, Letter) with 6–30+ copies, cut lines, and 300 DPI JPG/PDF export in your browser.',
  alternates: { canonical: 'https://cbtrank.com/tools/passport-sheet' },
};

export default function PassportSheetPage() {
  return (
    <ToolsShell active="passport-sheet" breadcrumbLabel="Passport Photo Sheet">
      <PassportSheetClient />
    </ToolsShell>
  );
}
