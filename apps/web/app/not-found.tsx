import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md space-y-4 py-16 text-center">
      <p className="text-sm font-semibold text-brand">404</p>
      <h1 className="text-3xl font-bold text-ink">We can&apos;t find that page</h1>
      <p className="text-muted">The link may be old, or the page may have moved.</p>
      <Link href="/" className="inline-flex min-h-11 items-center rounded-xl bg-brand px-5 font-semibold text-brand-fg hover:brightness-110">
        Back to home
      </Link>
    </div>
  );
}
