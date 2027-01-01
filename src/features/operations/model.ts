import { z } from 'zod';
import {
  DescriptionSchema,
  OptionGroupsSchema,
} from '../catalog/extensions/schemas';
import { stages, type Ticket } from '../ordering/domain';
const name = z.object({
  vi: z.string().trim().min(1).max(300),
  en: z.string().trim().max(300),
  ko: z.string().trim().max(300),
});
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,160}$/);
const version = z.string().regex(/^\d*$/);
const branch = z.enum(['nam-quang', 'hung-phuoc']);
const sort = z.number().int().min(-2147483648).max(2147483647);
const category = z.object({ id, version, name, sort });
const item = category.extend({
  category: id,
  price: z.number().int().positive().max(100000000),
  description: DescriptionSchema,
  image: z.string().max(256).nullable(),
  groups: OptionGroupsSchema,
  published: z.boolean(),
  available: z.boolean(),
});
const store = z
  .object({
    id: branch,
    version,
    opens: z.number().int().min(0),
    closes: z.number().int().max(1440),
    lead: z.number().int().min(1).max(180),
    paused: z.boolean(),
    blocked: z.array(id).max(2000),
  })
  .refine((s) => s.opens + s.lead < s.closes);
const promo = z
  .object({
    enabled: z.boolean(),
    starts: z.string().datetime().nullable(),
    ends: z.string().datetime().nullable(),
    version,
  })
  .refine((p) => !p.starts || !p.ends || p.starts < p.ends);
const username = z.string().regex(/^[a-z0-9._-]{3,48}$/);
const account = z.object({
  username,
  role: z.enum(['manager', 'staff']),
  branch,
  enabled: z.boolean(),
  version,
});
export const command = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('login'),
    username,
    password: z.string().min(1).max(128),
  }),
  z.object({ action: z.literal('logout') }),
  z.object({ action: z.literal('load') }),
  z.object({ action: z.literal('inbox') }),
  z.object({
    action: z.literal('reconcile'),
    reference: id,
    amount: z.number().int().nonnegative(),
  }),
  z.object({
    action: z.literal('orders'),
    q: z.string().trim().max(100),
    store: z.union([branch, z.literal('')]),
    filter: z.union([z.enum(stages), z.literal('open'), z.literal('')]),
    day: z.union([z.iso.date(), z.literal('')]),
    page: z.number().int().min(1).max(100000),
  }),
  z.object({ action: z.literal('item'), value: item }),
  z.object({ action: z.literal('category'), value: category }),
  z.object({
    action: z.literal('account'),
    value: account,
    password: z.union([z.literal(''), z.string().min(12).max(128)]),
  }),
  z.object({ action: z.literal('branch'), value: store }),
  z.object({ action: z.literal('promo'), value: promo }),
  z.object({
    action: z.literal('transition'),
    reference: z.string().max(30),
    store: branch,
    status: z.enum(stages),
    version: z.number().int().positive(),
    reason: z.string().trim().max(200),
  }),
]);
export type Command = z.infer<typeof command>;
export type Account = z.infer<typeof account>;
export type Item = z.infer<typeof item>;
export type Category = z.infer<typeof category>;
export type Store = z.infer<typeof store>;
export type Promo = z.infer<typeof promo>;
export type Inbox = {
  orders: (Ticket & {
    created: string;
    reconciled?: boolean;
    history: { status: Ticket['status']; at: string }[] | null;
  })[];
  today: { pending: number; count: number; completed: number; value: number };
};
export type Data = Inbox & {
  me: {
    role: 'owner' | 'staff' | 'manager';
    branch: Store['id'] | null;
    username: string;
  };
  stores: Store[];
  items: Item[];
  categories: Category[];
  photos: string[];
  accounts: Account[];
  promo: Promo;
  audit: { actor: string; action: string; target: string; recorded: string }[];
};
