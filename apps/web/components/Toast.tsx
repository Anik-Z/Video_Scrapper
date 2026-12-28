'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { IconCheck, IconAlert, IconX } from './Icons';

type Tone = 'ok' | 'bad' | 'info';
interface ToastItem { id: number; tone: Tone; message: string }
interface ToastApi { show: (message: string, tone?: Tone) => void }

const ToastContext = createContext<ToastApi>({ show: () => undefined });

export function useToast(): ToastApi {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const show = useCallback((message: string, tone: Tone = 'info') => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev.slice(-2), { id, tone, message }]);
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  const api = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
        {items.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto animate-fade-up flex max-w-md items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink shadow-lg"
          >
            {t.tone === 'ok' ? <IconCheck className="text-ok" aria-hidden="true" /> : t.tone === 'bad' ? <IconAlert className="text-bad" aria-hidden="true" /> : null}
            <span>{t.message}</span>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => setItems((prev) => prev.filter((x) => x.id !== t.id))}
              className="ml-auto rounded p-1 text-muted hover:text-ink"
            >
              <IconX aria-hidden="true" width={14} height={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
