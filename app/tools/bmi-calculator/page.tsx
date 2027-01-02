import type { Metadata } from 'next';
import ToolsShell from '../_components/ToolsShell';
import BmiCalculatorClient from './BmiCalculatorClient';

export const metadata: Metadata = {
  title: 'BMI, BMR, Daily Calorie & Water Intake Calculator Free',
  description: 'Calculate your exact BMI with WHO spectrum gauge, healthy weight range, BMR, daily TDEE calories, and water intake.',
  alternates: { canonical: 'https://cbtrank.com/tools/bmi-calculator' },
};

export default function BmiCalculatorPage() {
  return (
    <ToolsShell active="bmi-calculator" breadcrumbLabel="BMI & Health Calculator">
      <BmiCalculatorClient />
    </ToolsShell>
  );
}
