import { it, expect } from 'vitest';
import { change, choiceKey, quote, restore } from '@/features/menu/domain/cart';
import { parsePublishedMenu } from '@/features/menu/domain/published-menu';
import data from '@/features/menu/data/print-menu.json';
const { items } = parsePublishedMenu(data);
it('checks required choices and extras against every published option and recalculates prices', () => {
  for (const item of items) {
    const groups = item.optionGroups ?? [];
    const defaults = groups.flatMap((g) =>
      g.choices.slice(0, g.minSelections).map((c) => choiceKey(g.id, c.id)),
    );
    expect(quote(item, []).valid).toBe(!defaults.length);
    expect(quote(item, defaults).valid).toBe(true);
    for (const g of groups)
      for (const c of g.choices) {
        const picks = defaults
          .filter((k) => !g.choices.some((v) => choiceKey(g.id, v.id) === k))
          .concat(choiceKey(g.id, c.id));
        const result = quote(item, picks);
        expect(result.valid).toBe(true);
        expect(result.price).toBe(
          item.priceVnd +
            c.priceVnd +
            result.choices
              .filter((v) => v !== c)
              .reduce((n, v) => n + v.priceVnd, 0),
        );
      }
  }
});
it('merges identical choices in either order, separates variants and drops stale lines', () => {
  const item = items.find((i) => i.name.en === 'Ice Cream Waffle')!;
  const g = item.optionGroups![0]!;
  const picks = g.choices.slice(0, 2).map((c) => choiceKey(g.id, c.id));
  const base = { id: item.id, quantity: 1, picks };
  const lines = change(
    change([base], { ...base, picks: [...picks].reverse() }, 1),
    { ...base, picks: [] },
    1,
  );
  expect(lines.map((l) => l.quantity)).toEqual([2, 1]);
  expect(
    restore(JSON.stringify([...lines, { ...base, picks: ['invalid'] }]), items),
  ).toEqual(lines);
  expect(
    restore(JSON.stringify(lines), [{ ...item, isAvailable: false }]),
  ).toEqual([]);
});
