'use client';
import { useEffect, useState, useRef } from 'react';
import type { Locale } from '@/i18n/types';
import { stores } from '@/lib/stores';
import { nextStages, type Ticket, type Stage, type Branch } from './domain';
import { copy } from './copy';
import {
  api,
  ApiError,
  field,
  primary,
  SummaryPanel,
  dateLabel,
} from './shared';
type Inbox = { store: Branch; tickets: Ticket[] };
export function Staff({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const [inbox, set] = useState<Inbox>();
  const [error, report] = useState('');
  const [online, connected] = useState(false);
  const [tick, refresh] = useState(0);
  const [busy, lock] = useState(false);
  const [updated, stamp] = useState('');
  const [notice, notify] = useState('');
  const last = useRef('');
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    async function sync() {
      try {
        const data = await api<Inbox>({ action: 'inbox' });
        if (!live) return;
        set(data);
        connected(true);
        stamp(new Date().toLocaleTimeString());
        const fresh = data.tickets.filter((r) => r.status === 'received');
        const ids = fresh.map((i) => i.reference).join(',');
        if (last.current !== ids) {
          notify(ids);
          last.current = ids;
        }
      } catch (e) {
        if (!live) return;
        connected(false);
        if (e instanceof ApiError && e.status === 401) {
          set(undefined);
          return;
        }
      }
      timer = setTimeout(sync, 3500);
    }
    void sync();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [tick]);
  async function act(payload: object) {
    if (busy) return;
    lock(true);
    report('');
    try {
      await api(payload);
      refresh((n) => n + 1);
    } catch (e) {
      report(e instanceof ApiError && e.status === 409 ? t.conflict : t.error);
    } finally {
      lock(false);
    }
  }
  const labels = {
    vi: [
      'Quầy nhận đơn thử',
      'Khóa chi nhánh',
      'Đăng nhập',
      'Đăng xuất',
      'Lý do từ chối',
      'Đơn mới',
      'Chưa có đơn',
      'Tiếp nhận',
      'Bắt đầu làm',
      'Báo sẵn sàng',
      'Đã giao món',
      'Từ chối',
    ],
    en: [
      'Test orders',
      'Branch key',
      'Sign in',
      'Sign out',
      'Reason for declining',
      'New orders',
      'No orders',
      'Accept',
      'Prepare',
      'Mark ready',
      'Complete',
      'Decline',
    ],
    ko: [
      '테스트 주문',
      '지점 키',
      '로그인',
      '로그아웃',
      '거절 이유',
      '새 주문',
      '주문 없음',
      '수락',
      '준비 시작',
      '준비 완료',
      '수령 완료',
      '거절',
    ],
  }[locale];
  const verbs: Partial<Record<Stage, string | undefined>> = {
    accepted: labels[7],
    preparing: labels[8],
    ready: labels[9],
    completed: labels[10],
    rejected: labels[11],
  };
  return (
    <main data-ordering-screen className="mx-auto max-w-[1200px] px-5 py-10">
      <p className="mb-4 text-xs font-medium tracking-[.14em] text-botanical">
        NAVIDO · SPECIALTY COFFEE &amp; ROASTERY
      </p>
      <h1 className="mb-6 text-3xl font-light tracking-tight md:text-5xl">
        {labels[0]}
        {inbox?.store && ' · ' + stores.find((s) => s.id === inbox.store)?.name}
      </h1>
      {error && <p role="alert">{error}</p>}
      {!inbox ? (
        <form
          className="mt-6 max-w-sm"
          onSubmit={(e) => {
            e.preventDefault();
            const key = new FormData(e.currentTarget).get('key');
            e.currentTarget.reset();
            void act({ action: 'login', key });
          }}
        >
          <label>
            {labels[1]}
            <input
              className={field}
              type="password"
              name="key"
              required
              autoComplete="off"
            />
          </label>
          <button disabled={busy} className={primary}>
            {labels[2]}
          </button>
        </form>
      ) : (
        <>
          <div className="my-3 flex justify-between">
            <span>{online ? '● ' + updated : t.error}</span>
            <button
              className="underline"
              onClick={() => act({ action: 'logout' })}
            >
              {labels[3]}
            </button>
          </div>
          <div
            aria-live="polite"
            className="mb-4 break-words rounded-xl bg-amber-100 p-3 empty:hidden"
          >
            {notice && labels[5] + ' · ' + notice}
          </div>
          {!inbox.tickets.length && labels[6]}
          <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            {inbox.tickets.map((ticket) => (
              <article
                key={ticket.reference}
                className="space-y-3 rounded-2xl border border-botanical/30 p-4"
              >
                <h2 className="font-semibold">
                  {ticket.reference} · {t[ticket.status]}
                </h2>
                <p>
                  {dateLabel(ticket.pickup, locale)} · {t.unpaid}
                </p>
                <p className="break-words">
                  {ticket.customer} · {ticket.phone}
                  <br />
                  {ticket.note}
                </p>
                <SummaryPanel locale={locale} summary={ticket.summary} />
                {nextStages[ticket.status].map((status) => (
                  <form
                    key={status}
                    onSubmit={(e) => {
                      e.preventDefault();
                      void act({
                        action: 'transition',
                        reference: ticket.reference,
                        version: ticket.version,
                        status,
                        reason:
                          new FormData(e.currentTarget).get('reason') ?? '',
                      });
                    }}
                  >
                    {status === 'rejected' && (
                      <input
                        required
                        name="reason"
                        maxLength={200}
                        placeholder={labels[4]}
                        aria-label={labels[4]}
                        className={field}
                      />
                    )}
                    <button
                      className={
                        status === 'rejected'
                          ? 'min-h-11 text-red-800 underline'
                          : primary
                      }
                      disabled={busy || !online}
                    >
                      {verbs[status]}
                    </button>
                  </form>
                ))}
                {ticket.reason && <p>{ticket.reason}</p>}
              </article>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
