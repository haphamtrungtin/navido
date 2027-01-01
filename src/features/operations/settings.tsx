import { useState } from 'react';
import { timeMinutes } from '../catalog/extensions/schemas';
import { stores } from '@/lib/stores';
import type { Store, Account } from './model';
import { type Controls, storeName, date } from './shared';
const clock = (n: number) =>
  [Math.floor(n / 60), n % 60].map((x) => String(x).padStart(2, '0')).join(':');
const local = (iso: string | null) =>
  iso ? new Date(Date.parse(iso) + 25200000).toISOString().slice(0, 16) : '';
const utc = (s: string) => (s ? new Date(s + ':00+07:00').toISOString() : null);
export function Settings(props: Controls & { path: string }) {
  const { data, path, busy, save } = props;
  const [promo, set] = useState(data.promo);
  if (path === '/admin/promotions')
    return (
      <div className="split">
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            void save({ action: 'promo', value: promo });
          }}
        >
          <h2>Brunch &amp; đồ uống</h2>
          <p>
            Mỗi món brunch giảm 20% giá gốc của một đồ uống đủ điều kiện. Ưu
            tiên giá cao nhất, không giảm phần thêm.
          </p>
          <label>
            <input
              type="checkbox"
              checked={promo.enabled}
              onChange={(e) => set({ ...promo, enabled: e.target.checked })}
            />
            Bật tại cả hai chi nhánh
          </label>
          {(['starts', 'ends'] as const).map((k) => (
            <label key={k}>
              {k === 'starts' ? 'Bắt đầu' : 'Kết thúc'}
              <input
                type="datetime-local"
                value={local(promo[k])}
                onChange={(e) => set({ ...promo, [k]: utc(e.target.value) })}
              />
            </label>
          ))}
          <p>Giờ Việt Nam. Để trống nếu không giới hạn thời gian.</p>
          <button disabled={busy}>Lưu ưu đãi</button>
        </form>
        <div className="coffee" />
      </div>
    );
  if (path === '/admin/team')
    return (
      <>
        <p>
          Quản lý được cập nhật giờ và món hết của chi nhánh. Nhân viên được xử
          lý đơn. Chỉ chủ quán sửa thực đơn chung.
        </p>
        {[...data.accounts, null].map((a) => (
          <Member {...props} key={a?.username ?? '+'} account={a} />
        ))}
        <h2>Hoạt động gần đây</h2>
        {data.audit.map((a, i) => (
          <div className="between line" key={i}>
            <strong>{a.actor}</strong>
            <span>
              {(
                {
                  item: 'Lưu món',
                  branch: 'Chi nhánh',
                  category: 'Danh mục',
                  promo: 'Ưu đãi',
                  account: 'Tài khoản',
                  accepted: 'Nhận đơn',
                  preparing: 'Chuẩn bị',
                  ready: 'Sẵn sàng',
                  completed: 'Đã giao',
                  rejected: 'Từ chối',
                } as Record<string, string>
              )[a.action] ?? a.action}{' '}
              · {a.target}
            </span>
            {date(a.recorded)}
          </div>
        ))}
      </>
    );
  return (
    <>
      <p>
        Giờ nhận đơn thử nghiệm tại Việt Nam. Thay đổi ở đây chỉ áp dụng cho
        lịch lấy món, không đổi giờ công bố trên trang chủ.
      </p>
      <div className="split">
        {data.stores.map((s) => (
          <Branch {...props} key={s.id} store={s} />
        ))}
      </div>
      <h2>Kênh nhận đơn</h2>
      <div className="line between">
        <strong>Quầy &amp; quản trị</strong>
        <span className="pill">Nội bộ · Bản thử</span>
      </div>
      <div className="line between">
        <strong>iPOS · Zalo Business</strong>
        <span>Chưa kết nối</span>
      </div>
      <div className="line between">
        <strong>VietQR · Thanh toán trực tuyến</strong>
        <span>Chưa bật</span>
      </div>
      <p className="muted">
        Đơn thử chỉ lưu tại máy này. Không gửi tin nhắn, không thu tiền. Trạng
        thái đã giao không xác nhận thanh toán.
      </p>
    </>
  );
}
function Member({
  account,
  data,
  busy,
  save,
}: Controls & { account: Account | null }) {
  const [v, set] = useState<Account>(
    account ?? {
      username: '',
      role: 'staff',
      enabled: true,
      branch: 'nam-quang',
      version: '',
    },
  );
  const [password, change] = useState('');
  return (
    <details className="panel">
      <summary>
        {account
          ? account.username +
            ' · ' +
            storeName(account.branch) +
            (account.enabled ? '' : ' · Đã khóa')
          : '+ Thêm tài khoản'}
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save({ action: 'account', value: v, password });
        }}
      >
        <div className="split">
          <label>
            Tên đăng nhập
            <input
              required
              pattern="[a-z0-9._\-]{3,48}"
              disabled={!!account}
              value={v.username}
              onChange={(e) => set({ ...v, username: e.target.value })}
            />
          </label>
          <label>
            {account ? 'Đổi mật khẩu (tùy chọn)' : 'Mật khẩu'}
            <input
              required={!account}
              type="password"
              autoComplete="new-password"
              value={password}
              minLength={12}
              maxLength={128}
              placeholder="Ít nhất 12 ký tự"
              onChange={(e) => change(e.target.value)}
            />
          </label>
          <label>
            Vai trò
            <select
              value={v.role}
              onChange={(e) =>
                set({ ...v, role: e.target.value as Account['role'] })
              }
            >
              <option value="manager">Quản lý</option>
              <option value="staff">Nhân viên</option>
            </select>
          </label>
          <label>
            Chi nhánh
            <select
              value={v.branch}
              onChange={(e) =>
                set({ ...v, branch: e.target.value as Account['branch'] })
              }
            >
              {data.stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {storeName(s.id)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          <input
            type="checkbox"
            checked={v.enabled}
            onChange={(e) => set({ ...v, enabled: e.target.checked })}
          />
          Cho phép đăng nhập
        </label>
        <button disabled={busy}>Lưu tài khoản</button>
      </form>
    </details>
  );
}
function Branch({ data, store, busy, save }: Controls & { store: Store }) {
  const [v, set] = useState(store),
    [q, search] = useState('');
  const locked = data.me.role === 'staff';
  const info = stores.find((s) => s.id === v.id)!;
  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        void save({ action: 'branch', value: v });
      }}
    >
      <h2>{info.name}</h2>
      <p>
        {info.address} · {info.phone}
      </p>
      <fieldset disabled={locked}>
        <div className="split">
          {(['opens', 'closes'] as const).map((k) => (
            <label key={k}>
              {k === 'opens' ? 'Mở cửa' : 'Đóng cửa'}
              <input
                type="time"
                required
                value={clock(v[k])}
                onChange={(e) => {
                  if (e.target.value)
                    set({ ...v, [k]: timeMinutes(e.target.value) });
                }}
              />
            </label>
          ))}
        </div>
        <label>
          Chuẩn bị (phút)
          <input
            type="number"
            required
            min={1}
            max={180}
            value={v.lead || ''}
            onChange={(e) => set({ ...v, lead: +e.target.value })}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={v.paused}
            onChange={(e) => set({ ...v, paused: e.target.checked })}
          />
          Tạm ngừng nhận đơn
        </label>
        <details>
          <summary>Món hết tại đây ({v.blocked.length})</summary>
          <input
            aria-label="Tìm món"
            type="search"
            placeholder="Tìm món"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <div className="scroll">
            {data.items
              .filter((i) => i.name.vi.toLowerCase().includes(q.toLowerCase()))
              .map((i) => (
                <label key={i.id}>
                  <input
                    type="checkbox"
                    checked={v.blocked.includes(i.id)}
                    onChange={(e) =>
                      set({
                        ...v,
                        blocked: e.target.checked
                          ? [...v.blocked, i.id]
                          : v.blocked.filter((id) => id !== i.id),
                      })
                    }
                  />
                  {i.name.vi}
                </label>
              ))}
          </div>
        </details>
        {!locked && <button disabled={busy}>Lưu chi nhánh</button>}
      </fieldset>
    </form>
  );
}
