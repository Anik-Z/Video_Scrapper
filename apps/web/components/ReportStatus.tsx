'use client';

import { useState, type FormEvent } from 'react';
import { apiFetch, messageOf } from '@/lib/api';
import { Alert, Badge, Button, Card } from './ui';

interface StatusView {
  ticket_ref: string;
  status: string;
  created_at: string;
  acknowledged_at: string | null;
  decided_at: string | null;
}

const FIELD = 'mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-ink focus:border-brand focus:outline-none focus:shadow-glow';

export function ReportStatus() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<StatusView | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const id = String(f.get('report_id') ?? '').trim();
      const { body } = await apiFetch<StatusView>(`/v1/reports/${encodeURIComponent(id)}`, {
        headers: { 'X-Report-Token': String(f.get('code') ?? '').trim() },
      });
      setView(body);
    } catch (err) {
      setError(messageOf(err));
      setView(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Card className="space-y-4">
          <div>
            <label htmlFor="report_id" className="block text-sm font-medium text-ink">Report ID</label>
            <input id="report_id" name="report_id" required className={FIELD} />
          </div>
          <div>
            <label htmlFor="code" className="block text-sm font-medium text-ink">Status code</label>
            <input id="code" name="code" required autoComplete="off" className={FIELD} />
          </div>
          <Button type="submit" disabled={busy}>{busy ? 'Checking…' : 'Check status'}</Button>
        </Card>
      </form>
      {error && <Alert title="We couldn't find that report">{error}</Alert>}
      {view && (
        <Card className="space-y-2">
          <p className="text-sm text-muted">Reference</p>
          <p className="font-mono text-lg text-ink">{view.ticket_ref}</p>
          <p className="pt-2">
            Status:{' '}
            <Badge tone={view.status === 'actioned' ? 'ok' : view.status === 'rejected' ? 'bad' : 'brand'}>
              {view.status.replace(/_/g, ' ')}
            </Badge>
          </p>
          <p className="text-sm text-muted">Received {new Date(view.created_at).toLocaleString()}</p>
        </Card>
      )}
    </div>
  );
}
