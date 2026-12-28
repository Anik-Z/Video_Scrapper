import type { Metadata } from 'next';
import { SectionTitle } from '@/components/ui';

export const metadata: Metadata = { title: 'FAQ' };

const QA: [string, string][] = [
  ['Why does the app say a video is private or needs sign-in?', 'We only download what anyone can view without signing in. We never use your accounts, passwords, or browser cookies.'],
  ['How long do files last?', 'A prepared file is available for 15 minutes, then it is deleted from our storage. The countdown on the download page shows the time left.'],
  ['Why did my link stop working when it worked yesterday?', 'Platforms change their sites often, and our downloader must keep up. The status page shows whether the downloader is current. If it says an update is needed, the team is working on it.'],
  ['What is the largest video supported?', 'Videos up to 60 minutes long and files up to 1 GB. For long videos, choose a lower quality to finish faster.'],
  ['Is this legal?', 'You may download content you own, content in the public domain, or content you have permission to download. Read the Terms and Acceptable Use Policy before you use the service.'],
  ['Do you keep my history?', 'Your recent downloads are stored only in this browser. You can clear them at any time from the home page.'],
  ['How do I report a video?', 'Use the Report page. Copyright notices are reviewed under our copyright procedure and removed quickly when valid.'],
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <SectionTitle eyebrow="Help" title="Frequently asked questions" />
      <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {QA.map(([q, a]) => (
          <details key={q} className="group p-5 open:bg-surface2/40">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
              {q}
              <span aria-hidden="true" className="text-muted transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 text-muted">{a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
