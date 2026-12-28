'use client';

import { useCallback, useEffect, useState } from 'react';
import type { StatusView } from '@vd/shared/client';
import { apiFetch, messageOf } from '@/lib/api';
import { Alert, Badge, Card, Spinner } from './ui';
import { IconRefresh } from './Icons';

const REFRESH_MS = 30_000;

const COMPONENT_LABEL = { ok: 'Operational', down: 'Down', degraded: 'Degraded', operational: 'Operational', unavailable: 'Unavailable' } as const;
const COMPONENT_TONE = { ok: 'ok', down: 'bad', degraded: 'warn', operational: 'ok', unavailable: 'bad' } as const;

export function StatusBoard() {
  const [data, setData] = useState<StatusView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [updated, setUpdated] = useState<Date | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { body } = await apiFetch<StatusView>('/v1/status');
      setData(body);
      setError(null);
      setUpdated(new Date());
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const id = setInterval(() => void load(), REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  if (error && !data) {
    return <Alert title="The status service can't be reached right now">{error}</Alert>;
  }
  if (!data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2" aria-busy="true">
        {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}
      </div>
    );
  }

  const overall = data.status === 'ok' ? { tone: 'ok' as const, text: 'All systems operational' } : data.status === 'degraded' ? { tone: 'warn' as const, text: 'Some features are degraded' } : { tone: 'bad' as const, text: 'Major outage' };

  return (
    <div className="space-y-6">
      <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className={['h-3 w-3 rounded-full', overall.tone === 'ok' ? 'bg-ok' : overall.tone === 'warn' ? 'bg-warn' : 'bg-bad'].join(' ')} aria-hidden="true" />
          <div>
            <p className="font-semibold text-ink">{overall.text}</p>
            <p className="text-xs text-muted">
              Checked {updated ? updated.toLocaleTimeString() : '…'} · refreshes every 30 seconds
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex min-h-10 items-center gap-2 self-start rounded-xl bg-surface2 px-3 text-sm font-medium text-ink hover:bg-line disabled:opacity-60 sm:self-auto"
        >
          {loading ? <Spinner /> : <IconRefresh aria-hidden="true" width={16} height={16} />} Refresh
        </button>
      </Card>

      <section aria-labelledby="services-heading" className="space-y-3">
        <h2 id="services-heading" className="text-lg font-semibold text-ink">Services</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <ServiceCard name="Web and API" value={COMPONENT_LABEL.ok} tone="ok" detail="Responding normally" />
          <ServiceCard
            name="Database"
            value={data.components.database === 'ok' ? 'Operational' : 'Down'}
            tone={data.components.database === 'ok' ? 'ok' : 'bad'}
            detail="Stores job records"
          />
          <ServiceCard
            name="Job queue"
            value={data.components.redis === 'ok' ? 'Operational' : 'Down'}
            tone={data.components.redis === 'ok' ? 'ok' : 'bad'}
            detail={data.components.queue ? `${data.components.queue.waiting} waiting · ${data.components.queue.active} active` : 'Queue counts unavailable'}
          />
          <ServiceCard
            name="Extractor"
            value={data.extractor?.version ? (data.extractor.outdated ? 'Update needed' : 'Current') : 'Unknown'}
            tone={data.extractor?.version && !data.extractor.outdated ? 'ok' : 'warn'}
            detail={
              data.extractor?.version
                ? `yt-dlp ${data.extractor.version}${data.extractor.age_days !== null ? ` · ${data.extractor.age_days} days old` : ''}`
                : 'Worker has not reported its version yet'
            }
          />
        </div>
      </section>

      <section aria-labelledby="platforms-heading" className="space-y-3">
        <h2 id="platforms-heading" className="text-lg font-semibold text-ink">Platforms</h2>
        <Card className="divide-y divide-line p-0">
          {data.platforms.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="font-medium text-ink">{p.name}</p>
                {p.note && <p className="text-xs text-muted">{p.note}</p>}
              </div>
              <Badge tone={COMPONENT_TONE[p.status]}>{COMPONENT_LABEL[p.status]}</Badge>
            </div>
          ))}
        </Card>
      </section>

      {error && <Alert tone="warn" title="Showing the last known status">{error}</Alert>}
    </div>
  );
}

function ServiceCard({ name, value, tone, detail }: { name: string; value: string; tone: 'ok' | 'warn' | 'bad'; detail: string }) {
  return (
    <Card className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold text-ink">{name}</p>
        <Badge tone={tone}>{value}</Badge>
      </div>
      <p className="text-sm text-muted">{detail}</p>
    </Card>
  );
}
