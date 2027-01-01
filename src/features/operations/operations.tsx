'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import { Catalog } from './catalog';
import { Settings } from './settings';
import { Orders } from './orders';
import { money, request, type Controls } from './shared';
import type { Data, Inbox } from './model';

const nav = [
  ['/admin', 'Tổng quan'],
  ['/admin/orders', 'Đơn hàng'],
  ['/admin/menu', 'Thực đơn'],
  ['/admin/settings', 'Chi nhánh'],
  ['/admin/promotions', 'Ưu đãi'],
  ['/admin/team', 'Nhân sự'],
] as const;
function Logo() {
  return (
    <Link className="wordmark" href="/vi">
      NAVIDO
    </Link>
  );
}
function Login() {
  const [error, set] = useState('');
  const [busy, wait] = useState(false);
  return (
    <div className="signin">
      <div
        className="interior"
        role="img"
        aria-label="Không gian cà phê NAVIDO"
      />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          wait(true);
          const fields = new FormData(e.currentTarget);
          try {
            await request({
              action: 'login',
              username: String(fields.get('username')).trim().toLowerCase(),
              password: String(fields.get('password')),
            });
            location.replace('/admin');
          } catch (err) {
            set((err as Error).message);
            wait(false);
          }
        }}
      >
        <Logo />
        <div>
          <small>Quản trị cửa hàng · Bản thử</small>
          <h1>Đăng nhập</h1>
        </div>
        <label>
          Tên đăng nhập
          <input autoComplete="username" required name="username" />
        </label>
        <label>
          Mật khẩu
          <input
            type="password"
            autoComplete="current-password"
            required
            name="password"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy}>{busy ? 'Đang kiểm tra…' : 'Đăng nhập'}</button>
        <Link href="/vi">← Về trang chủ</Link>
      </form>
    </div>
  );
}
export function Operations() {
  const path = usePathname();
  return path === '/admin/login' ? (
    <Login />
  ) : (
    <Workspace key={path} path={path} />
  );
}
function Workspace({ path }: { path: string }) {
  const [data, set] = useState<Data>();
  const [error, fail] = useState('');
  const [message, tell] = useState('');
  const [busy, wait] = useState(false);
  const [revision, refresh] = useState(0);
  const saving = useRef(false);
  const serial = useRef(0);
  useEffect(() => {
    let alive = true;
    const id = ++serial.current;
    request<Data>({ action: 'load' })
      .then((d) => {
        if (alive && id === serial.current) set(d);
      })
      .catch((e) => {
        if (alive) fail(e.message);
      });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (!data) return;
    let pending = false;
    let alive = true;
    const timer = setInterval(
      async () => {
        if (pending || saving.current || document.hidden) return;
        pending = true;
        const id = serial.current;
        try {
          const d = await request<Inbox>({ action: 'inbox' });
          if (alive && serial.current === id) {
            if (
              d.orders.some(
                (o) =>
                  o.status === 'received' &&
                  !data.orders.some((t) => o.reference === t.reference),
              )
            )
              tell('Có đơn mới cần xác nhận.');
            set({ ...data, ...d });
            fail((old) => (old.startsWith('Mất kết nối') ? '' : old));
          }
        } catch {
          if (alive) fail('Mất kết nối. Đang thử lại…');
        } finally {
          pending = false;
        }
      },
      path === '/admin' || path === '/admin/orders' ? 5000 : 15000,
    );
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [data, path]);
  useEffect(() => {
    const id = setTimeout(() => tell(''), 4500);
    return () => clearTimeout(id);
  }, [message]);
  if (!data)
    return (
      <div className="wrap section">
        <Logo />
        <p role="status">{error || 'Đang tải cửa hàng…'}</p>
        {error && <button onClick={() => location.reload()}>Thử lại</button>}
      </div>
    );
  const { me, today, items } = data;
  const owner = me.role === 'owner';
  const active = path.startsWith('/admin/menu') ? '/admin/menu' : path;
  const tabs = nav.filter((_, i) => owner || i <= 3);
  const title =
    (
      {
        '/admin/menu/categories': 'Danh mục',
        '/admin/menu/new': 'Thêm món',
        '/admin/menu/preview': 'Xem trước thực đơn',
      } as Record<string, string>
    )[path] ??
    (path.startsWith('/admin/menu/')
      ? 'Chỉnh sửa món'
      : tabs.find((t) => t[0] === active)?.[1]);
  const controls: Controls = {
    data,
    busy,
    save: async (cmd, to) => {
      if (saving.current) return;
      saving.current = true;
      wait(true);
      fail('');
      tell('');
      serial.current++;
      let done = false;
      try {
        await request(cmd);
        done = true;
        if (to) {
          location.assign(to);
          return;
        }
        const fresh = await request<Data>({ action: 'load' });
        set(fresh);
        refresh((v) => v + 1);
        tell('Đã lưu thay đổi.');
      } catch (e) {
        fail(
          done
            ? 'Đã lưu. Vui lòng tải lại để xem dữ liệu mới.'
            : (e as Error).message,
        );
      } finally {
        saving.current = false;
        wait(false);
      }
    },
  };
  const received = today.pending;
  return (
    <>
      <header>
        <div className="wrap topbar">
          <Logo />
          <nav aria-label="Quản trị" className={owner ? '' : 'limited'}>
            {tabs.map(([url, label]) => (
              <Link
                key={url}
                href={url}
                aria-current={active === url ? 'page' : undefined}
              >
                {label}
                {url === '/admin/orders' && received > 0 && <b>{received}</b>}
              </Link>
            ))}
          </nav>
          <button
            className="text"
            disabled={busy}
            onClick={() => controls.save({ action: 'logout' }, '/admin/login')}
          >
            Đăng xuất
          </button>
        </div>
      </header>
      <div className="wrap section">
        <div className="between">
          <small>
            {
              { owner: 'Chủ quán', manager: 'Quản lý', staff: 'Nhân viên' }[
                me.role
              ]
            }{' '}
            · {me.username} · Bản thử
          </small>
          <a className="text" href="/vi/menu" target="_blank" rel="noreferrer">
            Xem menu ↗
          </a>
        </div>
        {active === '/admin' ? (
          <>
            <section className="hero">
              <div>
                <small>NAVIDO · Specialty Coffee &amp; Roastery</small>
                <h1>Tổng quan hôm nay</h1>
                <p>
                  {received
                    ? received + ' đơn đang chờ xác nhận'
                    : 'Đã xử lý hết đơn mới'}
                </p>
                <Link className="button" href="/admin/orders">
                  Quản lý đơn hàng →
                </Link>
              </div>
              <div className="roast" role="img" aria-label="Cà phê NAVIDO" />
            </section>
            <div className="stats">
              {[
                ['Đơn mới trong ngày', today.count],
                ['Đã hoàn tất', today.completed],
                ['Giá trị đơn hoàn tất', money(today.value)],
                ['Món chưa có ảnh', items.filter((i) => !i.image).length],
              ].map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
            <div className="between">
              <h2>Đơn cần xử lý</h2>
              <Link href="/admin/orders">Tất cả đơn →</Link>
            </div>
            <Orders {...controls} compact />
          </>
        ) : (
          <>
            <h1>{title ?? 'Không có quyền truy cập'}</h1>
            {active === '/admin/orders' ? (
              <Orders {...controls} />
            ) : active === '/admin/menu' ? (
              <Catalog {...controls} path={path} key={revision} />
            ) : title ? (
              <Settings {...controls} path={path} key={revision} />
            ) : null}
          </>
        )}
      </div>
      {(message || error) && (
        <div role={error ? 'alert' : 'status'} className="toast">
          {error || message}
          <button
            className="text"
            aria-label="Đóng"
            onClick={() => {
              fail('');
              tell('');
            }}
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}
