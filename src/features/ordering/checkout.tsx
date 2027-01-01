'use client';
import type { DisplayMenuItem } from '../menu/domain/types';
import { basket, summarize } from './domain';

import { useCallback, useEffect, useState, useRef } from 'react';
import { stores } from '@/lib/stores';
import type { Locale } from '@/i18n/types';
import { copy } from './copy';
import {
  api,
  ApiError,
  dateLabel,
  field,
  panel,
  primary,
  SummaryPanel,
} from './shared';
import type { Branch, Summary } from './domain';
import { cartKey } from '../menu/components/cart-state';
import { restore } from '../menu/domain/cart';
import { formatPriceVnd } from '../menu/domain/normalize';
type Availability = { id: Branch; slots: string[] };
type Estimate = { summary: Summary; quote: string };
const pending = 'navido.pending';
export function Checkout({
  offer = true,
  locale,
  items,
}: {
  offer?: boolean;
  locale: Locale;
  items: DisplayMenuItem[];
}) {
  const t = copy[locale];
  const [options, setOptions] = useState<Availability[]>([]);
  const [store, select] = useState('');
  const [pickup, time] = useState('');
  const [estimate, setEstimate] = useState<Estimate>();
  const [error, report] = useState('');
  const [invalidPhone, markPhone] = useState(false);
  const phoneHelp = {
    vi: 'Nhập 8–15 chữ số, có thể bắt đầu bằng +. Ví dụ 0900000000.',
    en: 'Enter 8–15 digits with an optional leading +. Example 0900000000.',
    ko: '숫자 8~15자리를 입력하세요. 앞에 +를 붙일 수 있습니다. 예시 0900000000.',
  }[locale];
  const [busy, lock] = useState(false);
  const [attempt, retry] = useState(0);
  const [uncertain, mark] = useState(false);
  const [snapshot, setSnapshot] = useState('');
  function retryOrder() {
    report('');
    setEstimate(undefined);
    select('');
    time('');
    retry((n) => n + 1);
  }
  const sending = useRef(false);
  const list = options.find((o) => o.id === store)?.slots ?? [];
  const branch = stores.find((s) => s.id === store);
  const lines = restore(snapshot || '[]', [], true);
  const preview = basket(items, lines, offer);
  const finish = useCallback(
    (ref: string, source: string) => {
      try {
        if (localStorage.getItem(cartKey) === source)
          localStorage.setItem(cartKey, '[]');
        sessionStorage.removeItem(pending);
      } catch {}
      location.replace('/' + locale + '/orders/' + encodeURIComponent(ref));
    },
    [locale],
  );
  useEffect(() => {
    let live = true;
    async function start() {
      try {
        const prior = sessionStorage.getItem(pending);
        if (prior) {
          const { intent, source } = JSON.parse(prior);
          try {
            const receipt = await api<{ reference: string }>({
              action: 'recover',
              intent,
            });
            if (live) finish(receipt.reference, source);
            return;
          } catch (e) {
            if (!(e instanceof ApiError && e.status === 404)) throw e;
          }
        }
        const saved = localStorage.getItem(cartKey) ?? '[]';
        if (!live) return;
        setSnapshot(saved);
        const available = await api<Availability[]>({ action: 'stores' });
        if (live) {
          setOptions(available);
          report('');
          mark(false);
        }
      } catch {
        if (live) report(t.error);
      }
    }
    void start();
    const sync = (e: StorageEvent) => {
      if (e.key === cartKey && live) {
        report(t.conflict);
        setEstimate(undefined);
      }
    };
    window.addEventListener('storage', sync);
    return () => {
      live = false;
      window.removeEventListener('storage', sync);
    };
  }, [attempt, t, finish]);
  useEffect(() => {
    if (!snapshot || !store || !pickup) return;
    let live = true;
    api<Estimate>({
      action: 'quote',
      store,
      pickup,
      lines: restore(snapshot, [], true),
    })
      .then((v) => {
        if (live) {
          setEstimate(v);
          report('');
        }
      })
      .catch((e) => {
        if (live)
          report(
            e instanceof ApiError && e.status === 409 ? t.conflict : t.error,
          );
      });
    return () => {
      live = false;
    };
  }, [store, pickup, snapshot, t, attempt]);
  return (
    <main data-ordering-screen className="mx-auto max-w-5xl px-5 py-8">
      <a href={'/' + locale + '/menu'} className="underline">
        ← {t.back}
      </a>
      <h1 className="my-5 text-3xl font-light md:text-5xl">{t.pickup}</h1>
      <p className="mb-6 rounded-xl bg-amber-100 p-3 text-sm text-amber-950">
        {t.trial}
      </p>
      {error && !snapshot && (
        <div role="alert" className="mb-4 text-red-800">
          {error}{' '}
          <button className="min-h-11 underline" onClick={retryOrder}>
            {uncertain ? t.resume : t.retry}
          </button>
        </div>
      )}
      {!snapshot ? (
        <p>{t.busy}</p>
      ) : !lines.length ? (
        <p>{t.empty}</p>
      ) : (
        <form
          className="grid items-start gap-6 md:grid-cols-[1.2fr_1fr]"
          onSubmit={async (e) => {
            e.preventDefault();
            if (sending.current || !estimate || error || uncertain) return;
            const data = new FormData(e.currentTarget);
            sending.current = true;
            lock(true);
            try {
              if (localStorage.getItem(cartKey) !== snapshot) {
                report(t.conflict);
                return;
              }
              const prior = sessionStorage.getItem(pending);
              const intent = prior
                ? JSON.parse(prior).intent
                : crypto.randomUUID();
              sessionStorage.setItem(
                pending,
                JSON.stringify({ intent, source: snapshot }),
              );
              const result = await api<{ reference: string }>({
                action: 'submit',
                store,
                pickup,
                lines,
                quote: estimate.quote,
                intent,
                customer: String(data.get('customer')).trim(),
                phone: String(data.get('phone')).replace(/[ -]/g, ''),
                note: data.get('note'),
              });
              finish(result.reference, snapshot);
            } catch (e) {
              if (e instanceof ApiError && [409, 422].includes(e.status)) {
                sessionStorage.removeItem(pending);
                report(t.conflict);
                setEstimate(undefined);
              } else {
                mark(true);
                report(t.error);
              }
            } finally {
              lock(false);
              sending.current = false;
            }
          }}
        >
          {preview.valid && (
            <details className="rounded-xl border border-botanical/20 p-3 md:hidden">
              <summary>
                {t.summary} ·{' '}
                {formatPriceVnd(
                  estimate?.summary.total ?? preview.total,
                  locale,
                )}
              </summary>
              <SummaryPanel
                summary={estimate?.summary ?? summarize(preview)}
                locale={locale}
              />
            </details>
          )}
          <fieldset className={panel + ' min-w-0'} disabled={busy}>
            <h2 className="mb-4 text-xl">{t.branch}</h2>
            {options.map((o) => {
              const s = stores.find((b) => b.id === o.id)!;
              return (
                <label
                  key={o.id}
                  className="mb-3 flex cursor-pointer gap-3 rounded-xl border border-botanical/20 p-3 has-checked:border-botanical has-checked:bg-botanical/10"
                >
                  <input
                    type="radio"
                    className="size-5 shrink-0 accent-botanical"
                    name="branch"
                    required
                    checked={store === s.id}
                    disabled={!o.slots.length}
                    onChange={() => {
                      select(s.id);
                      time('');
                      setEstimate(undefined);
                      report('');
                    }}
                  />
                  <span>
                    <b>{s.name}</b>
                    <span className="block text-sm text-muted-ink">
                      {s.address}
                    </span>
                    {!o.slots.length && t.closed}
                  </span>
                </label>
              );
            })}
            <label>
              {t.time}
              <select
                className={field}
                value={pickup}
                disabled={!branch}
                required
                onChange={(e) => {
                  time(e.target.value);
                  setEstimate(undefined);
                  report('');
                }}
              >
                <option value="">{t.select} · GMT+7</option>
                {list.map((slot) => (
                  <option key={slot} value={slot}>
                    {dateLabel(slot, locale)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t.name}
              <input
                className={field}
                name="customer"
                required
                maxLength={80}
                pattern=".*[^ ].*"
                autoComplete="off"
              />
            </label>
            <label>
              {t.phone}
              <input
                className={field + ' scroll-mt-32'}
                aria-describedby="phone-help"
                aria-invalid={invalidPhone}
                onInvalid={(e) => {
                  e.preventDefault();
                  markPhone(true);
                  e.currentTarget.focus();
                  e.currentTarget.scrollIntoView({ block: 'center' });
                }}
                onChange={(e) => {
                  if (invalidPhone) markPhone(!e.target.validity.valid);
                }}
                type="tel"
                name="phone"
                pattern="[+]?[0-9]{8,15}"
                placeholder="0900000000"
                required
                maxLength={16}
                autoComplete="tel"
              />
              <span
                id="phone-help"
                role={invalidPhone ? 'alert' : undefined}
                className={
                  invalidPhone
                    ? 'block mb-4 text-red-800 font-semibold'
                    : 'block mb-4 text-sm text-muted-ink'
                }
              >
                {invalidPhone ? '⚠ ' : ''}
                {phoneHelp}
              </span>
            </label>
            <label>
              {t.orderNote}
              <textarea name="note" maxLength={400} className={field} />
            </label>
            <p>{t.method}</p>
          </fieldset>
          <div className="md:sticky md:top-24">
            {estimate || preview.valid ? (
              <SummaryPanel
                summary={estimate?.summary ?? summarize(preview)}
                locale={locale}
              />
            ) : (
              <div className={panel}>
                <h2>
                  {t.summary} · {lines.reduce((n, l) => n + l.quantity, 0)}
                </h2>
                <p className="mt-3 text-muted-ink">{t.invalid}</p>
              </div>
            )}
            {branch && pickup && (
              <p className="my-3">
                {branch.name} · {dateLabel(pickup, locale)}
              </p>
            )}
            <button
              className={primary + ' mt-4'}
              disabled={!estimate || busy || !!error || uncertain}
            >
              {busy ? t.busy : t.send}
              {estimate &&
                ' · ' + formatPriceVnd(estimate.summary.total, locale)}
            </button>
            {error && (
              <div role="alert" className="text-red-800">
                {error}{' '}
                <button
                  type="button"
                  className="min-h-11 underline"
                  onClick={retryOrder}
                >
                  {uncertain ? t.resume : t.retry}
                </button>
              </div>
            )}
          </div>
        </form>
      )}
    </main>
  );
}
