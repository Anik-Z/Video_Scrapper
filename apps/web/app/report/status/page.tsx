import type { Metadata } from 'next';
import { ReportStatus } from '@/components/ReportStatus';
import { SectionTitle } from '@/components/ui';

export const metadata: Metadata = { title: 'Check report status', robots: { index: false, follow: false } };

export default function ReportStatusPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <SectionTitle eyebrow="Trust and safety" title="Check a report">
        Enter the report ID and status code from your confirmation email.
      </SectionTitle>
      <ReportStatus />
    </div>
  );
}
