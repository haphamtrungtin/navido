import {
  orderingEnabled,
  acceptsOrderOrigin,
  stagingOrigin,
} from '@/lib/ordering-mode';
import { transition } from '@/features/ordering/transition';
import { summarize } from '@/features/ordering/domain';
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import postgres from 'postgres';
import { z } from 'zod';
import { parsePublishedMenu } from '@/features/menu/domain/published-menu';
import {
  basket,
  slots,
  stages,
  type BranchSettings,
} from '@/features/ordering/domain';
import { lineKey } from '@/features/menu/domain/cart';

export const runtime = 'nodejs';
const store = z.enum(['nam-quang', 'hung-phuoc']);
const lines = z
  .array(
    z
      .object({
        id: z.string().min(1).max(160),
        picks: z.array(z.string().max(200)).max(200),
        quantity: z.number().int().min(1).max(99),
        note: z.string().trim().max(200).optional(),
      })
      .strict(),
  )
  .min(1)
  .max(50);
const base = z.object({ store, pickup: z.string().datetime(), lines });
const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('stores') }).strict(),
  base.extend({ action: z.literal('quote') }).strict(),
  base
    .extend({
      action: z.literal('submit'),
      intent: z.string().uuid(),
      quote: z.string().length(64),
      customer: z.string().trim().min(1).max(80),
      phone: z
        .string()
        .trim()
        .regex(/^\+?[0-9]{8,15}$/),
      note: z.string().trim().max(400),
    })
    .strict(),
  z
    .object({
      action: z.literal('receipt'),
      reference: z.string().regex(/^NV-[A-F0-9]{12}$/),
    })
    .strict(),
  z
    .object({ action: z.literal('recover'), intent: z.string().uuid() })
    .strict(),
  z.object({ action: z.literal('inbox') }).strict(),
  z
    .object({ action: z.literal('login'), key: z.string().min(32).max(128) })
    .strict(),
  z.object({ action: z.literal('logout') }).strict(),
  z
    .object({
      action: z.literal('transition'),
      reference: z.string().max(30),
      status: z.enum(stages),
      version: z.number().int().positive(),
      reason: z.string().trim().max(200),
    })
    .strict(),
]);
const hash = (v: unknown) =>
  createHash('sha256').update(JSON.stringify(v)).digest('hex');
const reply = (data: unknown, status = 200) =>
  NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
const fail = (status: number) => reply({ error: status }, status);
let pool: ReturnType<typeof postgres> | undefined;
function staff(key?: string) {
  if (key && key.length >= 32) {
    if (key === process.env.STAFF_NQ) return 'nam-quang';
    if (key === process.env.STAFF_HP) return 'hung-phuoc';
  }
}
// Ephemeral sessions for the single-process local simulator. Never send a staff secret back in a cookie.
const sessions = new Map<string, { branch: string; expires: number }>();
const throttle = new Map<string, { until: number; count: number }>();
function limited(bucket: string, max: number) {
  const now = Date.now();
  for (const [key, entry] of throttle)
    if (entry.until <= now) throttle.delete(key);
  const entry = throttle.get(bucket) ?? { until: now + 60000, count: 0 };
  throttle.set(bucket, entry);
  return ++entry.count > max;
}
export async function POST(req: NextRequest) {
  if (
    !orderingEnabled() ||
    process.env.MENU_BACKEND !== 'postgres' ||
    !process.env.ORDER_PASSWORD
  )
    return fail(404);
  if (
    !acceptsOrderOrigin(req.headers) ||
    !req.headers.get('content-type')?.startsWith('application/json')
  )
    return fail(403);
  if (Number(req.headers.get('content-length')) > 65536) return fail(413);
  const raw = await req.text();
  if (raw.length > 65536) return fail(413);
  let input;
  try {
    input = schema.safeParse(JSON.parse(raw));
  } catch {
    return fail(422);
  }
  if (!input.success) return fail(422);
  const a = input.data;
  const db = (pool ??= postgres({
    user: 'navido_trial',
    password: process.env.ORDER_PASSWORD,
    max: 5,
    connect_timeout: 5,
    idle_timeout: 15,
  }));
  const cookie = {
    httpOnly: true,
    secure: !!stagingOrigin(),
    sameSite: 'strict' as const,
    path: '/api/ordering',
    maxAge: 86400,
  };
  const guest = req.cookies.get('navido_guest')?.value;
  const token = req.cookies.get('navido_staff')?.value ?? '';
  for (const [k, v] of sessions) if (v.expires < Date.now()) sessions.delete(k);
  const branch = sessions.get(token)?.branch;
  try {
    if (a.action === 'login' || a.action === 'logout') {
      if (a.action === 'login' && limited('login', 20)) return fail(429);
      const id = a.action === 'login' ? staff(a.key) : null;
      if (a.action === 'login' && !id) return fail(403);
      const res = reply({ store: id });
      sessions.delete(token);
      const key = id ? randomUUID() : '';
      if (id) sessions.set(key, { branch: id, expires: Date.now() + 28800000 });
      res.cookies.set('navido_staff', key, {
        ...cookie,
        maxAge: id ? 28800 : 0,
      });
      return res;
    }
    if (a.action === 'inbox' || a.action === 'transition') {
      if (!branch) return fail(401);
      if (a.action === 'inbox') {
        const tickets =
          await db`select reference,store,pickup,summary,status,reason,version,payment,customer,phone,note from trial.orders where store=${branch} order by (status in ('completed','rejected')), created desc limit 100`;
        return reply({ store: branch, tickets });
      }
      const code = await transition(db, branch, a);
      return code === 200 ? reply({ ok: true }) : fail(code);
    }
    if (a.action === 'stores') {
      const rows = await db<
        BranchSettings[]
      >`select * from trial.branches order by id`;
      const res = reply(rows.map((s) => ({ id: s.id, slots: slots(s) })));
      if (!guest || !z.string().uuid().safeParse(guest).success)
        res.cookies.set('navido_guest', randomUUID(), cookie);
      return res;
    }
    if (!guest || !z.string().uuid().safeParse(guest).success) return fail(404);
    if (a.action === 'receipt' || a.action === 'recover') {
      const [order] =
        await db`select reference,store,pickup,summary,status,reason,version,payment from trial.orders where guest=${guest} and ${a.action === 'receipt' ? db`reference=${a.reference}` : db`intent=${a.intent}`}`;
      return order ? reply(order) : fail(404);
    }
    if (limited(guest, 100)) return fail(429);
    if (new Set(a.lines.map(lineKey)).size !== a.lines.length) return fail(422);
    return await db.begin(async (sql) => {
      if (a.action === 'submit') {
        await sql`select pg_advisory_xact_lock(hashtextextended(${guest + a.intent},0))`;
        const [prev] =
          await sql`select fingerprint,reference from trial.orders where guest=${guest} and intent=${a.intent}`;
        if (prev)
          return prev.fingerprint === hash(a)
            ? reply({ reference: prev.reference })
            : fail(409);
      }
      const [row] =
        await sql`select b.*,m.menu,p.active from trial.branches b cross join navido.public_menu m cross join navido.current_offer p where b.id=${a.store}`;
      if (!row || !slots(row as BranchSettings).includes(a.pickup))
        return fail(409);
      const result = basket(
        parsePublishedMenu(row.menu).items,
        a.lines,
        row.active,
        row.blocked,
      );
      if (!result.valid) return fail(409);
      const summary = summarize(result);
      const quote = hash([a.store, a.pickup, a.lines, summary]);
      if (a.action === 'quote') return reply({ quote, summary });
      if (a.quote !== quote) return fail(409);
      const reference = 'NV-' + randomBytes(6).toString('hex').toUpperCase();
      await sql`insert into trial.orders(reference,guest,intent,fingerprint,store,pickup,customer,phone,note,summary) values(${reference},${guest},${a.intent},${hash(a)},${a.store},${a.pickup},${a.customer},${a.phone},${a.note},${sql.json(summary)})`;
      await sql`insert into trial.events(reference,version,status,store) values(${reference},1,'received',${a.store})`;
      return reply({ reference }, 201);
    });
  } catch {
    return fail(503);
  }
}
