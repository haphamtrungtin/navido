import { useState, useEffect } from 'react';
import { nextStages, stages, type Stage } from '../ordering/domain';
import type { Inbox, Command } from './model';
import { request, money, date, storeName, type Controls } from './shared';
const labels: Record<Stage, string> = {
  received: 'Chờ xác nhận',
  accepted: 'Đã nhận',
  preparing: 'Đang chuẩn bị',
  ready: 'Chờ lấy',
  completed: 'Hoàn tất',
  rejected: 'Từ chối',
};
const actions: Record<Stage, string> = {
  ...labels,
  accepted: 'Nhận đơn',
  preparing: 'Bắt đầu làm',
  ready: 'Sẵn sàng giao',
  completed: 'Đã giao',
};
export function Orders({
  data,
  busy,
  save,
  compact,
}: Controls & { compact?: boolean }) {
  type Search = Extract<Command, { action: 'orders' }>;
  const [filter, choose] = useState<Search['filter']>('open'),
    [store, select] = useState<Search['store']>(''),
    [day, setDay] = useState(''),
    [q, find] = useState('');
  const [reject, set] = useState(''),
    [reason, explain] = useState('');
  const [page, go] = useState(1);
  const [result, show] = useState<{
    orders: Inbox['orders'];
    more: boolean;
    key: string;
  }>();
  const [failed, fail] = useState(false);
  const key = JSON.stringify([filter, store, day, q, page]);
  const remote = !compact && (data.orders.length >= 50 || page > 1);
  useEffect(() => {
    if (!remote) return;
    let live = true;
    const timer = setTimeout(() => {
      request<{ orders: Inbox['orders']; more: boolean }>({
        action: 'orders',
        filter,
        store,
        day,
        q,
        page,
      })
        .then((res) => {
          if (live) {
            show({ ...res, key });
            fail(false);
          }
        })
        .catch(() => {
          if (live) fail(true);
        });
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [remote, data.orders, filter, store, day, q, page, key]);
  const list = remote
    ? result?.key === key
      ? result.orders
      : []
    : data.orders.filter(
        (o) =>
          (!store || o.store === store) &&
          (!day ||
            new Date(Date.parse(o.pickup) + 25200000)
              .toISOString()
              .slice(0, 10) === day) &&
          (filter === 'open'
            ? nextStages[o.status].length > 0
            : !filter || filter === o.status) &&
          [o.customer, o.reference, o.phone]
            .join(' ')
            .toLowerCase()
            .includes(q.trim().toLowerCase()),
      );
  return (
    <>
      {!compact && (
        <>
          <div className="filters orders-filter">
            <input
              type="search"
              aria-label="Tìm đơn"
              placeholder="Mã đơn, tên hoặc điện thoại"
              value={q}
              maxLength={100}
              onChange={(e) => {
                go(1);
                find(e.target.value);
              }}
            />
            <select
              aria-label="Chi nhánh"
              value={store}
              onChange={(e) => {
                go(1);
                select(e.target.value as Search['store']);
              }}
            >
              <option value="">Tất cả chi nhánh</option>
              {data.stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {storeName(s.id)}
                </option>
              ))}
            </select>
            <select
              aria-label="Trạng thái"
              value={filter}
              onChange={(e) => {
                go(1);
                choose(e.target.value as Search['filter']);
              }}
            >
              <option value="open">Đang xử lý</option>
              <option value="">Tất cả trạng thái</option>
              {stages.map((s) => (
                <option key={s} value={s}>
                  {labels[s]}
                </option>
              ))}
            </select>
            <input
              type="date"
              aria-label="Ngày lấy món"
              title="Ngày lấy món"
              value={day}
              onChange={(e) => {
                go(1);
                setDay(e.target.value);
              }}
            />
          </div>
          <p className="muted">
            {list.length} đơn · Tự cập nhật mỗi 5 giây · Giờ Việt Nam
          </p>
        </>
      )}
      {remote && (
        <div className="actions">
          <button disabled={page === 1} onClick={() => go(page - 1)}>
            Trang trước
          </button>
          <span>Trang {page}</span>
          <button
            disabled={result?.key !== key || !result.more}
            onClick={() => go(page + 1)}
          >
            Trang sau
          </button>
        </div>
      )}
      {remote && failed ? (
        <p role="alert">Không tải được đơn. Đang thử lại…</p>
      ) : remote && result?.key !== key ? (
        <p role="status">Đang tìm đơn…</p>
      ) : (
        !list.length && <p className="empty">Không có đơn phù hợp.</p>
      )}
      {list.slice(0, compact ? 5 : undefined).map((o) => (
        <details className="ticket" key={o.reference}>
          <summary>
            <span>
              <strong>{o.customer}</strong>
              <em>{o.reference}</em>
            </span>
            <span>
              {storeName(o.store)}
              <em>Hẹn lấy {date(o.pickup)}</em>
            </span>
            <strong>{money(o.summary.total)}</strong>
            <span className={'pill ' + o.status}>{labels[o.status]}</span>
          </summary>
          <div className="ticket-body">
            <div>
              <p>
                <a href={'tel:' + o.phone}>{o.phone}</a> · Đặt lúc{' '}
                {date(o.created)}
              </p>
              {o.note && <p>Ghi chú · {o.note}</p>}
              {o.summary.lines.map((line, i) => (
                <div key={i} className="between">
                  <div>
                    {line.quantity} × {line.name.vi}
                    <em>
                      {line.options.map((p) => p.vi).join(' · ')} {line.note}
                    </em>
                  </div>
                  {money(line.price * line.quantity)}
                </div>
              ))}
              {o.summary.discount > 0 && (
                <p>Ưu đãi −{money(o.summary.discount)}</p>
              )}
              <strong>{money(o.summary.total)} · Chưa thanh toán</strong>
              {o.reason && <p>Lý do · {o.reason}</p>}
              {o.history && (
                <details>
                  <summary>Lịch sử đơn</summary>
                  <ol>
                    {o.history.map((h) => (
                      <li key={h.status}>
                        {date(h.at)} · {labels[h.status]}
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </div>
            <div className="actions">
              {o.status === 'completed' &&
                (o.reconciled ? (
                  <span>Đã đối soát thử</span>
                ) : (
                  data.me.role !== 'staff' && (
                    <button
                      disabled={busy}
                      onClick={() => {
                        if (
                          window.confirm(
                            'Đối soát thử ' +
                              o.reference +
                              ' · ' +
                              money(o.summary.total) +
                              '? Không thu tiền.',
                          )
                        )
                          void save({
                            action: 'reconcile',
                            reference: o.reference,
                            amount: o.summary.total,
                          });
                      }}
                    >
                      Đối soát thử
                    </button>
                  )
                ))}
              {nextStages[o.status].map((s) => (
                <button
                  key={s}
                  className={s === 'rejected' ? 'outline' : ''}
                  disabled={busy}
                  onClick={() => {
                    if (s === 'rejected') {
                      set(o.reference);
                      explain('');
                      return;
                    }
                    void save({
                      action: 'transition',
                      reference: o.reference,
                      version: o.version,
                      store: o.store,
                      status: s,
                      reason: '',
                    });
                  }}
                >
                  {actions[s]}
                </button>
              ))}
            </div>
            {reject === o.reference && o.status === 'received' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void save({
                    action: 'transition',
                    reference: o.reference,
                    version: o.version,
                    store: o.store,
                    status: 'rejected',
                    reason,
                  });
                }}
              >
                <label>
                  Lý do từ chối
                  <input
                    required
                    maxLength={200}
                    value={reason}
                    onChange={(e) => explain(e.target.value)}
                  />
                </label>
                <div className="actions">
                  <button disabled={busy || !reason.trim()}>
                    Xác nhận từ chối
                  </button>
                  <button
                    type="button"
                    className="outline"
                    onClick={() => set('')}
                  >
                    Hủy
                  </button>
                </div>
              </form>
            )}
          </div>
        </details>
      ))}
    </>
  );
}
