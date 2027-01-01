import type { Locale } from '@/i18n/types';
import { copy } from './copy';
import type { Summary } from './domain';
import { formatPriceVnd } from '../menu/domain/normalize';
export class ApiError extends Error {
  constructor(public status: number) {
    super(String(status));
  }
}
export async function api<T>(body: object): Promise<T> {
  const res = await fetch('/api/ordering', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new ApiError(res.status);
  return res.json();
}
export const field =
  'mt-1 mb-4 block min-h-12 w-full min-w-0 rounded-xl border border-botanical/30 bg-white px-3 py-2 text-base text-ink';
export const primary =
  'w-full cursor-pointer rounded-full bg-botanical px-5 py-3 text-center font-semibold text-white hover:bg-espresso disabled:cursor-not-allowed disabled:opacity-50';
export const panel =
  'rounded-2xl border border-botanical/20 bg-white/60 p-5 md:p-7';
export function dateLabel(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(
    { vi: 'vi-VN', en: 'en-GB', ko: 'ko-KR' }[locale],
    {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    },
  ).format(new Date(value));
}
export function SummaryPanel({
  summary,
  locale,
}: {
  summary: Summary;
  locale: Locale;
}) {
  const t = copy[locale],
    money = (n: number) => formatPriceVnd(n, locale);
  return (
    <div className={panel}>
      <h2 className="mb-3 text-xl">{t.summary}</h2>
      {summary.lines.map((line, i) => (
        <div
          key={i}
          className="flex justify-between gap-3 border-t border-botanical/15 py-4"
        >
          <div className="min-w-0 break-words">
            <b>
              {line.quantity} × {line.name[locale]}
            </b>
            <p className="text-sm text-muted-ink">
              {line.options.map((c) => c[locale]).join(' · ')}
            </p>
            <p className="text-sm italic">{line.note}</p>
          </div>
          <span className="whitespace-nowrap tabular-nums">
            {money(line.quantity * line.price)}
          </span>
        </div>
      ))}
      {summary.discount > 0 && (
        <div className="flex justify-between pb-3 text-sm text-botanical">
          {t.promo}
          <b>−{money(summary.discount)}</b>
        </div>
      )}
      <div className="flex justify-between border-t border-botanical/20 pt-4 text-lg font-semibold">
        {t.total}
        <span>{money(summary.total)}</span>
      </div>
    </div>
  );
}
