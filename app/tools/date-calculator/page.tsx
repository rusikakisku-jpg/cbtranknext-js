import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import DateCalculatorClient from './DateCalculatorClient';

export const metadata: Metadata = {
  title: 'Date Difference, Add Days & 7th CPC Salary Calculator',
  description: 'Calculate exact days and working days between dates, add/subtract days, and estimate Central Govt 7th CPC Gross & In-Hand Salary.',
  alternates: { canonical: 'https://cbtrank.com/tools/date-calculator' },
};

export default function DateCalculatorPage() {
  return (
    <ToolsShell active="date-calculator" breadcrumbLabel="Date & Salary Calculator">
      <DateCalculatorClient />
    </ToolsShell>
  );
}
