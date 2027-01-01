import { it, expect } from 'vitest';
import {
  basket,
  slots,
  nextStages,
  type BranchSettings,
} from '@/features/ordering/domain';
import { restore, lineKey, choiceKey } from '@/features/menu/domain/cart';
import { parsePublishedMenu } from '@/features/menu/domain/published-menu';
import raw from '@/features/menu/data/print-menu.json';
const { items } = parsePublishedMenu(raw);
const item = (name: string) => items.find((i) => i.name.en === name)!;
const entry = (name: string, quantity = 1) => ({
  id: item(name).id,
  picks: [] as string[],
  quantity,
});
it('pairs a brunch with the highest eligible base price, never discounts bakery or extras', () => {
  const lines = [
    entry('Egg Benedict'),
    entry('Avocado Coffee', 2),
    entry('Ice Cream Waffle'),
  ];
  const trial = basket(items, lines, true);
  expect(trial).toMatchObject({
    valid: true,
    subtotal: 610000,
    total: 591000,
    discount: 19000,
  });
  expect(basket(items, lines, false).discount).toBe(0);
  expect(
    basket(items, [...lines, entry('Big Breakfast', 3)], true).discount,
  ).toBe(38000);
  expect(basket(items, lines, true, [lines[0]!.id])).toMatchObject({
    valid: false,
    discount: 0,
  });
  const latte = item('Café Latte'),
    group = latte.optionGroups![0]!;
  const big = {
    ...entry('Café Latte'),
    picks: [choiceKey(group.id, group.choices[1]!.id)],
  };
  expect(basket(items, [big, entry('Egg Benedict')], true)).toMatchObject({
    total: 304000,
    discount: 16000,
  });
  expect(basket(items, [big, ...lines], true).discount).toBe(19000);
});
it('checks stale rows and notes without silently removing unavailable lines', () => {
  const line = entry('Avocado Coffee');
  expect(lineKey({ ...line, note: 'abc' })).not.toBe(lineKey(line));
  expect(restore(JSON.stringify([line]), [], true)).toEqual([line]);
  expect(basket([], [line], true).valid).toBe(false);
  expect(basket(items, [{ ...line, quantity: 0 }], true).valid).toBe(false);
  expect(basket(items, [entry('Café Latte')], true).valid).toBe(false);
});
it('computes test pickup windows in local time, including next day, and rejects paused stores', () => {
  const store: BranchSettings = {
    id: 'nam-quang',
    opens: 420,
    closes: 1320,
    lead: 15,
    paused: false,
    blocked: [],
  };
  expect(slots(store, Date.parse('2026-12-29T14:45:00Z'))[0]).toBe(
    '2026-12-29T15:00:00.000Z',
  );
  expect(slots(store, Date.parse('2026-12-29T14:46:00Z'))[0]).toBe(
    '2026-12-30T00:15:00.000Z',
  );
  expect(slots({ ...store, paused: true })).toEqual([]);
  expect(nextStages.received).toEqual(['accepted', 'rejected']);
  expect(nextStages.rejected).toEqual([]);
  expect(nextStages.completed).toEqual([]);
});
