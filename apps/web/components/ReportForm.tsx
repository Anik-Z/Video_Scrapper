'use client';

import { useState, type FormEvent } from 'react';
import { apiFetch, messageOf } from '@/lib/api';
import { Alert, Button, Card } from './ui';
import { IconCheck } from './Icons';

interface Receipt {
  report_id: string;
  ticket_ref: string;
  email_sent: boolean;
}

const FIELD = 'mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-ink placeholder:text-muted focus:border-brand focus:outline-none focus:shadow-glow';
const LABEL = 'block text-sm font-medium text-ink';

export function ReportForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const str = (k: string) => String(f.get(k) ?? '').trim();
    const opt = (k: string) => str(k) || undefined;

    setBusy(true);
    setError(null);
    try {
      const { body } = await apiFetch<Receipt>('/v1/reports', {
        method: 'POST',
        body: JSON.stringify({
          report_type: str('report_type'),
          content_url: str('content_url'),
          reporter: {
            name: str('name'),
            email: str('email'),
            organization: opt('organization'),
            relationship: opt('relationship'),
            address: opt('address'),
          },
          description: str('description'),
          good_faith_statement: f.get('good_faith') === 'on',
          accuracy_statement: f.get('accuracy') === 'on',
          signature: str('signature'),
        }),
      });
      setReceipt(body);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  if (receipt) {
    return (
      <Card className="animate-fade-up space-y-4 border-ok/40">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ok/15 text-ok"><IconCheck aria-hidden="true" /></span>
          <div>
            <h2 className="text-lg font-semibold text-ink">Report received</h2>
            <p className="text-sm text-muted">Reference <strong className="text-ink">{receipt.ticket_ref}</strong></p>
          </div>
        </div>
        <p className="text-sm text-ink">
          We emailed you a status code. Use it with your report ID on the{' '}
          <a href="/report/status" className="font-medium text-brand underline">report status page</a>.
          We aim to acknowledge copyright notices within one hour.
        </p>
      </Card>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <Card className="space-y-5">
        <div>
          <label htmlFor="report_type" className={LABEL}>Type of report</label>
          <select id="report_type" name="report_type" defaultValue="copyright" className={FIELD}>
            <option value="copyright">Copyright infringement</option>
            <option value="privacy">Privacy</option>
            <option value="abuse">Other abuse</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label htmlFor="content_url" className={LABEL}>Link to the content</label>
          <input id="content_url" name="content_url" type="url" required placeholder="https://…" className={FIELD} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className={LABEL}>Your full name</label>
            <input id="name" name="name" required className={FIELD} />
          </div>
          <div>
            <label htmlFor="email" className={LABEL}>Email</label>
            <input id="email" name="email" type="email" required className={FIELD} />
          </div>
          <div>
            <label htmlFor="organization" className={LABEL}>Organization (optional)</label>
            <input id="organization" name="organization" className={FIELD} />
          </div>
          <div>
            <label htmlFor="relationship" className={LABEL}>Your relationship to the work</label>
            <input id="relationship" name="relationship" placeholder="e.g. owner, authorized agent" className={FIELD} />
          </div>
        </div>
        <div>
          <label htmlFor="address" className={LABEL}>Postal address (required for copyright)</label>
          <input id="address" name="address" className={FIELD} />
        </div>
        <div>
          <label htmlFor="description" className={LABEL}>Describe the problem</label>
          <textarea id="description" name="description" required minLength={10} rows={5} className={FIELD} />
        </div>
      </Card>

      <Card className="space-y-4">
        <p className="text-sm font-semibold text-ink">Declarations</p>
        <label className="flex items-start gap-3 text-sm text-ink">
          <input type="checkbox" name="good_faith" required className="mt-0.5 h-4 w-4 accent-brand" />
          I believe in good faith that this use is not authorized by the copyright owner, its agent, or the law.
        </label>
        <label className="flex items-start gap-3 text-sm text-ink">
          <input type="checkbox" name="accuracy" required className="mt-0.5 h-4 w-4 accent-brand" />
          I state under penalty of perjury that this information is accurate and that I am the owner or authorized to act for the owner.
        </label>
        <div>
          <label htmlFor="signature" className={LABEL}>Electronic signature (type your full name)</label>
          <input id="signature" name="signature" required className={FIELD} />
        </div>
      </Card>

      {error && <Alert title="We couldn't send your report">{error}</Alert>}
      <div className="flex justify-end">
        <Button type="submit" disabled={busy} className="w-full sm:w-auto sm:min-w-44">
          {busy ? 'Submitting…' : 'Submit report'}
        </Button>
      </div>
    </form>
  );
}
