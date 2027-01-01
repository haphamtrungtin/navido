import Link from 'next/link';
import { useState } from 'react';
import { MenuItemImage } from '../menu/components/menu-item-image';
import { money, request, type Controls } from './shared';
import type { Category, Item } from './model';
import type { OptionGroup } from '../catalog/extensions/schemas';
const root = '/admin/menu';
const blank = { vi: '', en: '', ko: '' };
const langs = ['vi', 'en', 'ko'] as const;
const uid = () => crypto.randomUUID();
type Text = typeof blank;
function Names({
  value,
  set,
  desc = false,
}: {
  value: Text;
  set: (v: Text) => void;
  desc?: boolean;
}) {
  return (
    <div className="triple">
      {langs.map((k) => (
        <label key={k}>
          {desc ? 'Mô tả' : 'Tên'} · {k.toUpperCase()}
          {desc ? (
            <textarea
              maxLength={4000}
              value={value[k]}
              onChange={(e) => set({ ...value, [k]: e.target.value })}
            />
          ) : (
            <input
              required={k === 'vi'}
              maxLength={300}
              value={value[k]}
              onChange={(e) => set({ ...value, [k]: e.target.value })}
            />
          )}
        </label>
      ))}
    </div>
  );
}
function CategoryForm({
  category,
  busy,
  save,
}: Controls & { category: Category }) {
  const [v, set] = useState(category);
  return (
    <details className="panel">
      <summary>
        {category.version
          ? category.sort + ' · ' + category.name.vi
          : '+ Thêm danh mục'}
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save({ action: 'category', value: { ...v, id: v.id || uid() } });
        }}
      >
        <Names value={v.name} set={(name) => set({ ...v, name })} />
        <label>
          Thứ tự (không trùng)
          <input
            type="number"
            required
            value={v.sort}
            onChange={(e) => set({ ...v, sort: +e.target.value })}
          />
        </label>
        <button disabled={busy}>Lưu danh mục</button>
      </form>
    </details>
  );
}
export function Catalog(props: Controls & { path: string }) {
  const { data, path } = props;
  const { items, categories } = data;
  const owner = data.me.role === 'owner';
  const [q, find] = useState(''),
    [group, choose] = useState(''),
    [filter, select] = useState('');
  const [lang, set] = useState<(typeof langs)[number]>('vi');
  const preview = path === root + '/preview';
  const id = path.split('/')[3];
  const list = items.filter(
    (i) =>
      (!group || i.category === group) &&
      (!preview || i.published) &&
      (!filter ||
        (filter === 'missing'
          ? !i.image
          : filter === 'hidden'
            ? !i.published
            : !i.available)) &&
      Object.values(i.name)
        .join(' ')
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const item = items.find((i) => i.id === id);
  return (
    <>
      <div className="actions subnav">
        <Link href={root}>Tất cả món</Link>
        {owner && <Link href={root + '/categories'}>Danh mục</Link>}
        <Link href={root + '/preview'}>Xem trước</Link>
        {owner && (
          <Link className="button" href={root + '/new'}>
            + Thêm món
          </Link>
        )}
      </div>
      {!id || preview ? (
        <>
          <div className="filters">
            <input
              type="search"
              aria-label="Tìm món"
              placeholder="Tìm theo tên món…"
              value={q}
              onChange={(e) => find(e.target.value)}
            />
            <select
              aria-label="Danh mục"
              value={group}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">Tất cả danh mục</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name.vi}
                </option>
              ))}
            </select>
            {preview ? (
              <select
                aria-label="Ngôn ngữ"
                value={lang}
                onChange={(e) => set(e.target.value as typeof lang)}
              >
                {langs.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            ) : (
              <select
                aria-label="Hiển thị"
                value={filter}
                onChange={(e) => select(e.target.value)}
              >
                <option value="">Tất cả trạng thái</option>
                <option value="missing">Chưa có ảnh</option>
                <option value="hidden">Đang ẩn</option>
                <option value="sold">Hết món</option>
              </select>
            )}
          </div>
          <p className="muted">
            {list.length} món · {list.filter((i) => !i.image).length} chưa có
            ảnh
          </p>
          <div className={preview ? 'gallery' : ''}>
            {list.map((i) =>
              preview ? (
                <article key={i.id}>
                  <MenuItemImage src={i.image ?? undefined} alt={i.name.vi} />
                  <h3>{i.name[lang] || i.name.vi}</h3>
                  {money(i.price)}
                  {!i.available && ' · Hết món'}
                  <p>{i.description[lang] || i.description.vi}</p>
                </article>
              ) : (
                <div className="product" key={i.id}>
                  <MenuItemImage src={i.image ?? undefined} alt={i.name.vi} />
                  <div>
                    <strong>{i.name.vi}</strong>
                    <em>
                      {categories.find((c) => c.id === i.category)?.name.vi}
                    </em>
                  </div>
                  <span>{money(i.price)}</span>
                  <span className="pill">
                    {!i.published
                      ? 'Đang ẩn'
                      : i.available
                        ? 'Đang bán'
                        : 'Hết món'}
                  </span>
                  {owner && (
                    <Link
                      aria-label={'Sửa ' + i.name.vi}
                      href={root + '/' + i.id}
                    >
                      Sửa →
                    </Link>
                  )}
                </div>
              ),
            )}
          </div>
        </>
      ) : !owner ? (
        <p>Chỉ chủ quán có quyền sửa thực đơn.</p>
      ) : id === 'categories' ? (
        [
          ...categories,
          {
            id: '',
            version: '',
            name: blank,
            sort: Math.max(0, ...categories.map((c) => c.sort)) + 1,
          },
        ].map((c) => <CategoryForm key={c.id} category={c} {...props} />)
      ) : item || id === 'new' ? (
        <Editor {...props} item={item} />
      ) : (
        <p>Không tìm thấy món.</p>
      )}
    </>
  );
}
function Editor({ item, data, busy, save }: Controls & { item?: Item }) {
  const [v, set] = useState<Item>(
    item ?? {
      id: '',
      version: '',
      name: blank,
      description: blank,
      category: data.categories[0]?.id ?? '',
      sort: Math.max(0, ...data.items.map((i) => i.sort)) + 1,
      image: null,
      price: 0,
      groups: [],
      published: false,
      available: true,
    },
  );
  const [working, wait] = useState(false),
    [error, fail] = useState('');
  const patch = (fields: Partial<Item>) =>
    set((old) => ({ ...old, ...fields }));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!working)
          void save(
            { action: 'item', value: { ...v, id: v.id || uid() } },
            root,
          );
      }}
    >
      <div className="editgrid">
        <div>
          <MenuItemImage
            key={v.image}
            src={v.image ?? undefined}
            alt={v.name.vi}
          />
          <label>
            Thư viện ảnh
            <select
              value={v.image ?? ''}
              onChange={(e) => patch({ image: e.target.value || null })}
            >
              <option value="">No Image</option>
              {[
                ...new Set([...data.photos, ...(v.image ? [v.image] : [])]),
              ].map((p) => (
                <option key={p} value={p}>
                  {p.split('/').pop()}
                </option>
              ))}
            </select>
          </label>
          <label>
            Thêm ảnh · tối đa 5 MB
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={working}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                wait(true);
                fail('');
                try {
                  if (file.size > 5000000) throw Error('Ảnh vượt quá 5 MB.');
                  const photo = await request<{ path: string }>(file);
                  patch({ image: photo.path });
                } catch (err) {
                  fail((err as Error).message);
                } finally {
                  wait(false);
                }
              }}
            />
          </label>
          {error && <p role="alert">{error}</p>}
        </div>
        <div>
          <h2>{item?.name.vi ?? 'Món mới'}</h2>
          <p>Nhập tên tiếng Việt. Bản dịch trống sẽ dùng tiếng Việt.</p>
          <Names value={v.name} set={(name) => patch({ name })} />
          <Names
            desc
            value={v.description}
            set={(description) => patch({ description })}
          />
          <div className="triple">
            <label>
              Danh mục
              <select
                required
                value={v.category}
                onChange={(e) => patch({ category: e.target.value })}
              >
                {data.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name.vi}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Giá (đ)
              <input
                type="number"
                min={1}
                max={100000000}
                required
                value={v.price || ''}
                onChange={(e) => patch({ price: +e.target.value })}
              />
            </label>
            <label>
              Thứ tự
              <input
                type="number"
                required
                value={v.sort}
                onChange={(e) => patch({ sort: +e.target.value })}
              />
            </label>
          </div>
          <label>
            <input
              type="checkbox"
              checked={v.published}
              onChange={(e) => patch({ published: e.target.checked })}
            />
            Hiển thị trên menu
          </label>
          <label>
            <input
              type="checkbox"
              checked={v.available}
              onChange={(e) => patch({ available: e.target.checked })}
            />
            Còn món
          </label>
        </div>
      </div>
      <h2>Tùy chọn</h2>
      {v.groups.map((g) => (
        <Group
          key={g.id}
          g={g}
          change={(fields) =>
            patch({
              groups: v.groups.map((x) =>
                x.id === g.id ? { ...g, ...fields } : x,
              ),
            })
          }
          remove={() =>
            patch({ groups: v.groups.filter((x) => x.id !== g.id) })
          }
        />
      ))}
      <div className="actions">
        <button
          type="button"
          className="outline"
          disabled={v.groups.length >= 10}
          onClick={() =>
            patch({
              groups: [
                ...v.groups,
                {
                  id: uid(),
                  name: blank,
                  minSelections: 0,
                  maxSelections: 1,
                  active: true,
                  choices: [],
                  sortOrder: v.groups.length,
                },
              ],
            })
          }
        >
          + Nhóm tùy chọn
        </button>
        <button disabled={busy || working}>
          {working ? 'Đang tải ảnh…' : 'Lưu món'}
        </button>
        <Link href={root}>Hủy</Link>
      </div>
    </form>
  );
}
function Group({
  g,
  change,
  remove,
}: {
  g: OptionGroup;
  change: (fields: Partial<OptionGroup>) => void;
  remove: () => void;
}) {
  return (
    <fieldset className="panel">
      <legend>{g.name.vi || 'Nhóm mới'}</legend>
      <Names value={g.name} set={(name) => change({ name })} />
      <div className="triple">
        <label>
          Chọn ít nhất
          <input
            type="number"
            min={0}
            max={g.maxSelections}
            value={g.minSelections}
            onChange={(e) => change({ minSelections: +e.target.value })}
          />
        </label>
        <label>
          Chọn tối đa
          <input
            required
            type="number"
            min={1}
            max={g.active ? g.choices.filter((c) => c.active).length : 20}
            value={g.maxSelections}
            onChange={(e) => change({ maxSelections: +e.target.value })}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={g.active}
            onChange={(e) => change({ active: e.target.checked })}
          />
          Bật nhóm
        </label>
      </div>
      {g.choices.map((c) => {
        const update = (fields: Partial<typeof c>) =>
          change({
            choices: g.choices.map((x) =>
              x.id === c.id ? { ...c, ...fields } : x,
            ),
          });
        return (
          <div className="line" key={c.id}>
            <Names value={c.name} set={(name) => update({ name })} />
            <div className="triple">
              <label>
                Phụ thu (đ)
                <input
                  type="number"
                  min={0}
                  value={c.priceVnd}
                  onChange={(e) => update({ priceVnd: +e.target.value })}
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={c.active}
                  onChange={(e) => update({ active: e.target.checked })}
                />
                Còn hàng
              </label>
              <button
                type="button"
                className="text"
                onClick={() =>
                  change({ choices: g.choices.filter((x) => x.id !== c.id) })
                }
              >
                Bỏ lựa chọn
              </button>
            </div>
          </div>
        );
      })}
      <div className="actions">
        <button
          type="button"
          className="outline"
          disabled={g.choices.length >= 20}
          onClick={() =>
            change({
              choices: [
                ...g.choices,
                {
                  id: uid(),
                  name: blank,
                  priceVnd: 0,
                  active: true,
                  sortOrder: g.choices.length,
                },
              ],
            })
          }
        >
          + Lựa chọn
        </button>
        <button type="button" className="text" onClick={remove}>
          Bỏ nhóm
        </button>
      </div>
    </fieldset>
  );
}
