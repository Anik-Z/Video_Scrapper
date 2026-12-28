import type { Metadata } from 'next';
import { ReportForm } from '@/components/ReportForm';
import { SectionTitle } from '@/components/ui';

export const metadata: Metadata = { title: 'Report content' };

export default function ReportPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <SectionTitle eyebrow="Trust and safety" title="Report content">
        Use this form for copyright notices and other abuse reports. A false notice can have legal consequences. Read our{' '}
        <a className="font-medium text-brand underline" href="/legal/dmca">copyright procedure</a> first.
      </SectionTitle>
      <ReportForm />
    </div>
  );
}
