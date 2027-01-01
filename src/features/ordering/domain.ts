import { quote, type Entry } from '../menu/domain/cart';
import type { DisplayMenuItem } from '../menu/domain/types';
import { stores } from '@/lib/stores';
export type Branch = (typeof stores)[number]['id'];
export const stages = [
  'received',
  'accepted',
  'preparing',
  'ready',
  'completed',
  'rejected',
] as const;
export type Stage = (typeof stages)[number];
export const nextStages: Record<Stage, Stage[]> = {
  received: ['accepted', 'rejected'],
  accepted: ['preparing'],
  preparing: ['ready'],
  ready: ['completed'],
  completed: [],
  rejected: [],
};
export type BranchSettings = {
  id: Branch;
  opens: number;
  closes: number;
  lead: number;
  paused: boolean;
  blocked: string[];
};
export function slots(store: BranchSettings, now = Date.now()) {
  if (store.paused) return [];
  const minute = 60000;
  const start =
    Math.ceil((now + store.lead * minute) / (15 * minute)) * 15 * minute;
  return Array.from({ length: 96 }, (_, i) => new Date(start + i * 15 * minute))
    .filter((d) => {
      const local = ((d.getUTCHours() + 7) % 24) * 60 + d.getUTCMinutes();
      return local >= store.opens + store.lead && local <= store.closes;
    })
    .map((d) => d.toISOString());
}
const beverages = new Set([
  'seasonal',
  'signature',
  'coffee',
  'brew-coffee',
  'phin',
  'non-coffee',
  'fruit-juices',
  'frappuccino',
  'tea-pot-cup',
  'specialty-coffee',
]);
// Local trial only. Pair each brunch with the highest-priced eligible drink, excluding extras.
export function basket(
  items: DisplayMenuItem[],
  lines: Entry[],
  trial: boolean,
  blocked: string[] = [],
) {
  const rows = lines.map((line) => {
    const item = items.find((i) => i.id === line.id);
    const result = item && quote(item, line.picks);
    return {
      line,
      item,
      price: result?.price ?? 0,
      choices: result?.choices ?? [],
      valid:
        !!result?.valid &&
        !blocked.includes(line.id) &&
        line.quantity >= 1 &&
        line.quantity <= 99 &&
        Number.isInteger(line.quantity),
      discount: 0,
    };
  });
  let portions = trial
    ? rows.reduce(
        (n, r) =>
          n +
          (r.valid && r.item?.categoryId === 'brunch' ? r.line.quantity : 0),
        0,
      )
    : 0;
  for (const row of [...rows].sort(
    (a, b) => (b.item?.priceVnd ?? 0) - (a.item?.priceVnd ?? 0),
  )) {
    if (
      !portions ||
      !row.valid ||
      !row.item ||
      !beverages.has(row.item.categoryId)
    )
      continue;
    const n = Math.min(portions, row.line.quantity);
    row.discount = n * Math.round(row.item.priceVnd / 5);
    portions -= n;
  }
  const subtotal = rows.reduce(
    (sum, r) => sum + (r.valid ? r.line.quantity * r.price : 0),
    0,
  );
  const discount = rows.reduce((sum, r) => sum + r.discount, 0);
  return {
    rows,
    subtotal,
    discount,
    total: subtotal - discount,
    valid:
      rows.length > 0 &&
      rows.length <= 50 &&
      rows.every((r) => r.valid) &&
      Number.isSafeInteger(subtotal) &&
      subtotal <= 2147483647,
  };
}
export type Summary = {
  lines: {
    id: string;
    name: DisplayMenuItem['name'];
    options: DisplayMenuItem['name'][];
    note: string;
    quantity: number;
    price: number;
    discount: number;
  }[];
  subtotal: number;
  discount: number;
  total: number;
};
export type Receipt = {
  reference: string;
  store: Branch;
  pickup: string;
  summary: Summary;
  status: Stage;
  reason: string | null;
  version: number;
  payment: 'unpaid';
};
export type Ticket = Receipt & {
  customer: string;
  phone: string;
  note: string;
};

export function summarize(result: ReturnType<typeof basket>) {
  if (!result.valid) throw new Error('Invalid basket');
  const summary: Summary = {
    subtotal: result.subtotal,
    discount: result.discount,
    total: result.total,
    lines: result.rows.map((r) => ({
      id: r.line.id,
      name: r.item!.name,
      options: r.choices.map((c) => c.name),
      note: r.line.note ?? '',
      quantity: r.line.quantity,
      price: r.price,
      discount: r.discount,
    })),
  };
  return summary;
}
