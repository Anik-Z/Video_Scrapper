import type { Metadata } from 'next';
import { StatusBoard } from '@/components/StatusBoard';
import { SectionTitle } from '@/components/ui';

export const metadata: Metadata = { title: 'System status' };

export default function StatusPage() {
  return (
    <div className="space-y-8">
      <SectionTitle eyebrow="Dashboard" title="System status">
        Live health of the service, the download queue, and each platform. If downloads fail, check here first.
      </SectionTitle>
      <StatusBoard />
    </div>
  );
}
