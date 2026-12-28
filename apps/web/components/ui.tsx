import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand text-brand-fg shadow-sm hover:brightness-110 active:brightness-95',
  secondary: 'bg-surface2 text-ink hover:bg-line',
  ghost: 'text-muted hover:bg-surface2 hover:text-ink',
  danger: 'bg-bad text-white hover:brightness-110',
};

export function Button({
  variant = 'primary',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition',
        'disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        className,
      )}
    />
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6', className)}>{children}</div>;
}

type Tone = 'neutral' | 'ok' | 'warn' | 'bad' | 'brand';
const TONES: Record<Tone, string> = {
  neutral: 'bg-surface2 text-muted',
  ok: 'bg-ok/15 text-ok',
  warn: 'bg-warn/15 text-warn',
  bad: 'bg-bad/15 text-bad',
  brand: 'bg-brand/15 text-brand',
};

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', TONES[tone])}>
      {children}
    </span>
  );
}

export function Alert({ tone = 'bad', title, children }: { tone?: 'bad' | 'warn' | 'ok'; title?: string; children?: ReactNode }) {
  const palette = {
    bad: 'border-bad/40 bg-bad/10 text-bad',
    warn: 'border-warn/40 bg-warn/10 text-warn',
    ok: 'border-ok/40 bg-ok/10 text-ok',
  }[tone];
  return (
    <div role={tone === 'bad' ? 'alert' : 'status'} className={cx('rounded-xl border p-4 text-sm', palette)}>
      {title && <p className="font-semibold">{title}</p>}
      {children && <div className="mt-1 text-ink">{children}</div>}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx('inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent', className)}
    />
  );
}

export function SectionTitle({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className="space-y-2">
      {eyebrow && <p className="text-xs font-semibold uppercase tracking-wider text-brand">{eyebrow}</p>}
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h1>
      {children && <p className="max-w-2xl text-muted">{children}</p>}
    </div>
  );
}
