'use client';
import { useEffect, useState } from 'react';
import type { Locale } from '@/i18n/types';
import { stores } from '@/lib/stores';
import { api, ApiError, SummaryPanel, dateLabel, panel } from './shared';
import type { Receipt } from './domain';
import { copy } from './copy';

export function Confirmation({
  reference,
  locale,
}: {
  reference: string;
  locale: Locale;
}) {
  const t = copy[locale];
  const [order, set] = useState<Receipt>();
  const [error, report] = useState('');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let failures = 0;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    async function read() {
      try {
        const data = await api<Receipt>({ action: 'receipt', reference });
        if (!live) return;
        failures = 0;
        set(data);
        report('');
        if (['completed', 'rejected'].includes(data.status)) return;
      } catch (e) {
        if (!live) return;
        if (e instanceof ApiError && [404, 422].includes(e.status)) {
          set(undefined);
          report(t.notFound);
          return;
        }
        report(t.error);
        if (++failures >= 3) return;
      }
      timer = setTimeout(read, 4000 * Math.max(1, failures));
    }
    void read();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [reference, t, attempt]);
  const branch = stores.find((s) => s.id === order?.store);
  return (
    <main
      data-ordering-screen
      className="mx-auto max-w-xl space-y-5 px-5 py-10"
    >
      <p className="rounded-xl bg-amber-100 p-3 text-sm">{t.trial}</p>
      {error && (
        <p role="alert">
          {error}{' '}
          {error === t.error && (
            <button
              className="underline min-h-11"
              onClick={() => retry((n) => n + 1)}
            >
              {t.retry}
            </button>
          )}
        </p>
      )}
      {order && branch ? (
        <>
          <div className={panel}>
            <p className="text-sm tracking-widest">{order.reference}</p>
            <h1
              aria-live="polite"
              className="my-4 text-3xl font-light text-botanical"
            >
              {t[order.status]}
            </h1>
            {order.reason && (
              <p className="break-words text-red-800">{order.reason}</p>
            )}
            <p>
              {t.pickup} · <b>{branch.name}</b>
            </p>
            <p className="text-sm">{branch.address}</p>
            <p className="my-2">
              {t.time} · {dateLabel(order.pickup, locale)}
            </p>
            <p>
              {t.method} · {t.unpaid}
            </p>
            <a className="mt-3 inline-block underline" href={branch.call}>
              {branch.phone}
            </a>
          </div>
          <SummaryPanel locale={locale} summary={order.summary} />
        </>
      ) : (
        !error && t.busy
      )}
      <a
        className="block py-3 text-center underline"
        href={'/' + locale + '/menu'}
      >
        {t.back}
      </a>
    </main>
  );
}
