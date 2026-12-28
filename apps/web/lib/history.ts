// Download history lives only in this browser (docs/01, FR-017). Nothing is sent to the server.
const KEY = 'vd.history.v1';
const MAX_ITEMS = 25;

export interface HistoryItem {
  jobId: string;
  title: string;
  platform: string;
  formatLabel: string;
  createdAt: string;
  status: 'queued' | 'processing' | 'ready' | 'failed' | 'expired' | 'cancelled';
}

export function readHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as HistoryItem[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(items: HistoryItem[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
  } catch {
    /* quota or privacy mode: history is best effort */
  }
}

export function addHistory(item: HistoryItem): void {
  write([item, ...readHistory().filter((h) => h.jobId !== item.jobId)]);
}

export function updateHistory(jobId: string, patch: Partial<HistoryItem>): void {
  write(readHistory().map((h) => (h.jobId === jobId ? { ...h, ...patch } : h)));
}

export function removeHistory(jobId: string): void {
  write(readHistory().filter((h) => h.jobId !== jobId));
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
