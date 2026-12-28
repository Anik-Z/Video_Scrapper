'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { clearHistory, readHistory, removeHistory, type HistoryItem } from '@/lib/history';
import { timeAgo } from '@/lib/format';
import { Badge, Button, Card } from './ui';
import { IconX } from './Icons';

const TONE: Record<HistoryItem['status'], 'ok' | 'bad' | 'warn' | 'neutral' | 'brand'> = {
  ready: 'ok',
  failed: 'bad',
  expired: 'neutral',
  cancelled: 'neutral',
  queued: 'brand',
  processing: 'brand',
};

export function History() {
  const [items, setItems] = useState<HistoryItem[] | null>(null);

  useEffect(() => {
    setItems(readHistory());
  }, []);

  if (items === null) return null;
  if (items.length === 0) {
    return (
      <Card className="text-center">
        <p className="font-semibold text-ink">No downloads yet</p>
        <p className="mt-1 text-sm text-muted">Your recent downloads appear here. They are stored only in this browser.</p>
      </Card>
    );
  }

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-ink">Recent downloads</h2>
          <p className="text-xs text-muted">Saved only in this browser. Files themselves expire after 15 minutes.</p>
        </div>
        <Button
          variant="ghost"
          className="min-h-9 px-3 text-xs"
          onClick={() => {
            clearHistory();
            setItems([]);
          }}
        >
          Clear all
        </Button>
      </div>
      <ul className="divide-y divide-line">
        {items.map((item) => (
          <li key={item.jobId} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <Link href={`/download/${item.jobId}`} className="block truncate font-medium text-ink hover:underline">
                {item.title}
              </Link>
              <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <span>{item.formatLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{timeAgo(item.createdAt)}</span>
                <Badge tone={TONE[item.status]}>{item.status}</Badge>
              </p>
            </div>
            <button
              type="button"
              aria-label={`Remove ${item.title} from history`}
              onClick={() => {
                removeHistory(item.jobId);
                setItems((prev) => (prev ?? []).filter((h) => h.jobId !== item.jobId));
              }}
              className="rounded-lg p-2 text-muted hover:bg-surface2 hover:text-ink"
            >
              <IconX aria-hidden="true" width={16} height={16} />
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
