import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JobTracker } from '@/components/JobTracker';
import { SectionTitle } from '@/components/ui';

export const metadata: Metadata = { title: 'Your download' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function DownloadPage({ params }: { params: { jobId: string } }) {
  if (!UUID.test(params.jobId)) notFound();
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <SectionTitle eyebrow="Download" title="Your download" />
      <JobTracker jobId={params.jobId} />
    </div>
  );
}
