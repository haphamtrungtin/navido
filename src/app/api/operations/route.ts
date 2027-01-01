import {
  orderingEnabled,
  acceptsOrderOrigin,
  stagingOrigin,
} from '@/lib/ordering-mode';
import {
  randomUUID,
  randomBytes,
  scrypt,
  createHash,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';
import { NextRequest, NextResponse } from 'next/server';
import postgres from 'postgres';
import sharp from 'sharp';
import { command, type Data } from '@/features/operations/model';
import { menuImageAssets } from '@/features/catalog/images/assets';
import { transition } from '@/features/ordering/transition';
const reply = (data: unknown, status = 200) =>
  NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
const fail = (code: number) => reply({ error: code }, code);
const hash = (s: string) => createHash('sha256').update(s).digest('hex');
const derive = async (
  password: string,
  salt = randomBytes(16).toString('hex'),
) =>
  salt +
  ':' +
  ((await promisify(scrypt)(password, salt, 64)) as Buffer).toString('hex');
const cookie = 'navido_ops';
let pool: ReturnType<typeof postgres> | undefined;
let attempts = 0,
  reset = 0;
export async function POST(req: NextRequest) {
  if (
    !orderingEnabled() ||
    process.env.MENU_BACKEND !== 'postgres' ||
    !process.env.OPS_PASSWORD ||
    !process.env.OWNER_KEY ||
    process.env.OWNER_KEY.length < 32
  )
    return fail(404);
  if (!acceptsOrderOrigin(req.headers)) return fail(403);
  const type = req.headers.get('content-type') ?? '';
  const upload = ['image/png', 'image/jpeg', 'image/webp'].includes(type);
  if (!upload && !type.startsWith('application/json')) return fail(415);
  const max = upload ? 5000000 : 262144;
  const length = Number(req.headers.get('content-length'));
  if (!length || length > max) return fail(413);
  const db = (pool ??= postgres({
    user: 'navido_ops',
    password: process.env.OPS_PASSWORD,
    max: 5,
    idle_timeout: 15,
    connect_timeout: 5,
  }));
  const token = hash(req.cookies.get(cookie)?.value ?? '');
  try {
    const parsed = upload
      ? null
      : command.safeParse(await req.json().catch(() => null));
    if (parsed && !parsed.success) return fail(422);
    const a = parsed?.data;
    if (a?.action === 'login' || a?.action === 'logout') {
      let key = '';
      if (a.action === 'login') {
        if (Date.now() > reset) {
          attempts = 0;
          reset = Date.now() + 60000;
        }
        if (++attempts > 20) return fail(429);
        const [user] =
          await db`select secret from ops.accounts where username=${a.username} and enabled`;
        const owner = a.username === 'owner';
        const actual = owner
          ? a.password
          : await derive(a.password, user?.secret?.split(':')[0]);
        const expected = owner ? process.env.OWNER_KEY : user?.secret;
        if (
          !user ||
          !expected ||
          !timingSafeEqual(
            Buffer.from(hash(actual)),
            Buffer.from(hash(expected)),
          )
        )
          return fail(401);
        key = randomUUID();
        const created =
          await db`insert into ops.sessions(token,username) select ${hash(key)},username from ops.accounts where username=${a.username} and enabled and secret is not distinct from ${user.secret} returning username`;
        if (!created.length) return fail(401);
      }
      await db`delete from ops.sessions where token=${token} or expires<=now()`;
      const res = reply({ ok: true });
      res.cookies.set(cookie, key, {
        httpOnly: true,
        secure: !!stagingOrigin(),
        sameSite: 'strict',
        path: '/api/operations',
        maxAge: key ? 28800 : 0,
      });
      return res;
    }
    const [me] = await db<
      Data['me'][]
    >`select username,branch,role from ops.accounts join ops.sessions using(username) where enabled and token=${token} and expires>now()`;
    if (!me) return fail(401);
    const owner = me.role === 'owner';
    const scope = owner ? db`true` : db`store=${me.branch}`;
    if (a?.action === 'reconcile') {
      if (me.role === 'staff') return fail(403);
      const rows =
        await db`insert into ops.reconciliations(reference,actor,amount)
        select reference,${me.username},(summary->>'total')::bigint from trial.orders
        where ${scope} and reference=${a.reference} and status='completed' and (summary->>'total')::bigint=${a.amount}
        on conflict do nothing returning reference`;
      return rows.length ? reply({ ok: true }) : fail(409);
    }
    if (
      a?.action === 'load' ||
      a?.action === 'inbox' ||
      a?.action === 'orders'
    ) {
      const search = a.action === 'orders' ? a : null;
      const filters = search
        ? db`
        and ${search.store ? db`store=${search.store}` : db`true`}
        and ${search.filter === 'open' ? db`status not in ('completed','rejected')` : search.filter ? db`status=${search.filter}` : db`true`}
        and ${search.day ? db`(pickup at time zone 'Asia/Ho_Chi_Minh')::date=${search.day}::date` : db`true`}
        and ${search.q ? db`strpos(lower(customer || ' ' || reference || ' ' || phone),lower(${search.q}))>0` : db`true`}`
        : db``;

      const [orders, [today]] = await Promise.all([
        db`select reference,customer,phone,note,store,pickup,summary,version,status,reason,payment,created,exists(select 1 from ops.reconciliations r where r.reference=o.reference) as reconciled,(select json_agg(json_build_object('status',e.status,'at',e.recorded) order by e.version) from trial.events e where e.reference=o.reference and e.store=o.store) as history from trial.orders o where ${scope} ${filters} order by (status in ('completed','rejected')),created desc,reference limit ${search ? 51 : 200} offset ${search ? (search.page - 1) * 50 : 0}`,
        search
          ? Promise.resolve([])
          : db`select (select count(*)::int from trial.orders where ${scope} and status='received') as pending,count(*)::int as count,count(*) filter(where status='completed')::int as completed,coalesce(sum((summary->>'total')::bigint) filter(where status='completed'),0)::float8 as value from trial.orders where ${scope} and (created at time zone 'Asia/Ho_Chi_Minh')::date=(now() at time zone 'Asia/Ho_Chi_Minh')::date`,
      ]);
      if (search)
        return reply({ orders: orders.slice(0, 50), more: orders.length > 50 });
      if (a.action === 'inbox') return reply({ orders, today });
      const [stores, items, categories, photos, accounts, [promo], audit] =
        await Promise.all([
          db`select *,xmin::text as version from trial.branches where ${owner ? db`true` : db`id=${me.branch}`} order by id`,
          db`select id,name,category_id as category,price_vnd as price,image_path as image,description,option_groups as groups,available,published,sort_order as sort,xmin::text as version from navido.items order by sort_order,id`,
          db`select id,name,sort_order as sort,xmin::text as version from navido.categories order by sort_order`,
          db`select id from navido.photos`,
          owner
            ? db`select username,role,branch,enabled,xmin::text as version from ops.accounts where role<>'owner' order by username`
            : [],
          db`select enabled,starts,ends,xmin::text as version from navido.promo`,
          owner
            ? db`select * from ops.audit order by recorded desc limit 30`
            : [],
        ]);
      return reply({
        me,
        orders,
        today,
        stores,
        items,
        categories,
        photos: [
          ...new Set([
            ...menuImageAssets,
            ...photos.map((p) => '/api/photos/' + p.id),
          ]),
        ],
        accounts,
        promo,
        audit,
      });
    }
    if (a?.action === 'transition') {
      if (!owner && me.branch !== a.store) return fail(403);
      const code = await transition(db, a.store, a, me.username);
      return code === 200 ? reply({ ok: true }) : fail(code);
    }
    if (
      !owner &&
      !(
        me.role === 'manager' &&
        a?.action === 'branch' &&
        a.value.id === me.branch
      )
    )
      return fail(403);
    if (upload) {
      const input = Buffer.from(await req.arrayBuffer());
      if (input.length > max) return fail(413);
      const photo = sharp(input, { limitInputPixels: 24000000 });
      const metadata = await photo.metadata().catch(() => null);
      if (!metadata || !['png', 'jpeg', 'webp'].includes(metadata.format))
        return fail(422);
      const image = await photo
        .rotate()
        .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 88 })
        .toBuffer()
        .catch(() => null);
      if (!image) return fail(422);
      const id = randomUUID();
      await db`insert into navido.photos(id,image) values(${id},${image})`;
      return reply({ path: '/api/photos/' + id });
    }
    if (!a) return fail(422);
    return await db.begin(async (sql) => {
      let target: string;
      let rows: postgres.RowList<postgres.Row[]>;
      switch (a.action) {
        case 'item': {
          const v = a.value;
          target = v.id;
          if (v.image && !menuImageAssets.includes(v.image)) {
            if (
              !/^\/api\/photos\/[a-f0-9-]{36}$/.test(v.image) ||
              !(
                await sql`select id from navido.photos where id::text=${v.image.slice(12)}`
              ).length
            )
              return fail(422);
          }
          const values = {
            name: sql.json(v.name),
            category_id: v.category,
            price_vnd: v.price,
            image_path: v.image,
            description: sql.json(v.description),
            option_groups: sql.json(v.groups),
            published: v.published,
            available: v.available,
            sort_order: v.sort,
          };
          rows = v.version
            ? await sql`update navido.items set ${sql(values)} where id=${target} and xmin::text=${v.version} returning id`
            : await sql`insert into navido.items ${sql({ ...values, id: target, source_page: 'admin' })} returning id`;
          break;
        }
        case 'category': {
          const v = a.value;
          target = v.id;
          rows = v.version
            ? await sql`update navido.categories set name=${sql.json(v.name)},sort_order=${v.sort} where id=${target} and xmin::text=${v.version} returning id`
            : await sql`insert into navido.categories(id,name,sort_order) values(${target},${sql.json(v.name)},${v.sort}) returning id`;
          break;
        }
        case 'branch': {
          const v = a.value;
          target = v.id;
          if (
            v.blocked.length &&
            (
              await sql`select id from navido.items where id in ${sql(v.blocked)}`
            ).length !== v.blocked.length
          )
            return fail(422);
          rows =
            await sql`update trial.branches set opens=${v.opens},closes=${v.closes},lead=${v.lead},paused=${v.paused},blocked=${v.blocked} where id=${target} and xmin::text=${v.version} returning id`;
          break;
        }
        case 'promo': {
          const v = a.value;
          target = 'brunch';
          rows =
            await sql`update navido.promo set enabled=${v.enabled},starts=${v.starts},ends=${v.ends} where xmin::text=${v.version} returning id`;
          break;
        }
        case 'account': {
          const v = a.value;
          target = v.username;
          if (target === 'owner' || (!a.password && !v.version))
            return fail(422);
          const secret = a.password ? await derive(a.password) : null;
          rows = v.version
            ? await sql`update ops.accounts set role=${v.role},branch=${v.branch},enabled=${v.enabled},secret=coalesce(${secret},secret) where username=${target} and xmin::text=${v.version} returning username`
            : await sql`insert into ops.accounts(username,role,branch,secret,enabled) values(${target},${v.role},${v.branch},${secret},${v.enabled}) returning username`;
          await sql`delete from ops.sessions where username=${target} and ${rows.length > 0}`;
          break;
        }
        default:
          return fail(422);
      }
      if (!rows.length) return fail(409);
      await sql`insert into ops.audit(actor,action,target) values(${me.username},${a.action},${target})`;
      return reply({ ok: true });
    });
  } catch (error) {
    if (error instanceof postgres.PostgresError) {
      if (error.code === '23505') return fail(409);
      if (error.code.startsWith('23')) return fail(422);
      console.error('operations', error.code);
    }
    return fail(503);
  }
}
