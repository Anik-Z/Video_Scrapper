import Link from 'next/link';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 text-sm text-muted sm:grid-cols-2">
        <div className="space-y-2">
          <p className="font-semibold text-ink">Clipsave</p>
          <p>Save public videos you have permission to use. We never store your files for longer than 15 minutes.</p>
          <p className="text-xs">Not affiliated with YouTube, Instagram, Facebook, or TikTok.</p>
        </div>
        <ul className="grid grid-cols-2 gap-2 sm:justify-self-end">
          <li><Link className="hover:text-ink" href="/legal/terms">Terms</Link></li>
          <li><Link className="hover:text-ink" href="/legal/privacy">Privacy</Link></li>
          <li><Link className="hover:text-ink" href="/legal/acceptable-use">Acceptable use</Link></li>
          <li><Link className="hover:text-ink" href="/legal/dmca">Copyright</Link></li>
          <li><Link className="hover:text-ink" href="/status">System status</Link></li>
          <li><Link className="hover:text-ink" href="/report">Report content</Link></li>
        </ul>
      </div>
    </footer>
  );
}
