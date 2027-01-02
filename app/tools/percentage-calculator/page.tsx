import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import PercentageCalculatorClient from './PercentageCalculatorClient';

export const metadata: Metadata = {
  title: 'Percentage, Exam Marks, Negative Marking & CGPA Calculator',
  description: 'Calculate percentages, SSC/RRB/IBPS/NEET negative marking score & accuracy, CGPA to percentage, and shopping discounts instantly.',
  alternates: { canonical: 'https://cbtrank.com/tools/percentage-calculator' },
};

export default function PercentageCalculatorPage() {
  return (
    <ToolsShell active="percentage-calculator" breadcrumbLabel="Percentage & Marks Calculator">
      <PercentageCalculatorClient />
    </ToolsShell>
  );
}
