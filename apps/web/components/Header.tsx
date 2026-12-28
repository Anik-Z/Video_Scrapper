import Link from 'next/link';
import { ThemeToggle } from './ThemeToggle';

const NAV = [
  { href: '/supported', label: 'Platforms' },
  { href: '/editor', label: 'Editor' },
  { href: '/connections', label: 'Social' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/status', label: 'Status' },
  { href: '/faq', label: 'FAQ' },
  { href: '/report', label: 'Report' },
];

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-canvas/80 backdrop-blur">
      <nav aria-label="Main" className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-bold text-ink">
          <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-brand-fg">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v12m0 0l-5-5m5 5l5-5M4 19h16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" /></svg>
          </span>
          <span>Clipsave</span>
        </Link>
        <ul className="ml-auto hidden items-center gap-1 sm:flex">
          {NAV.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-surface2 hover:text-ink">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="ml-auto sm:ml-0">
          <ThemeToggle />
        </div>
      </nav>
      <nav aria-label="Secondary" className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 pb-2 sm:hidden">
        {NAV.map((item) => (
          <Link key={item.href} href={item.href} className="whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium text-muted hover:bg-surface2 hover:text-ink">
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
