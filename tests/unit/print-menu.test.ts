import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import data from '@/features/menu/data/print-menu.json';
import { parsePublishedMenu } from '@/features/menu/domain/published-menu';
import { isMenuImageAsset } from '@/features/catalog/images/assets';
import { featuredMenuItemIds } from '@/features/menu/domain/presentation';

const menu = parsePublishedMenu(data);

it('keeps the print catalog complete and all images local', () => {
  expect(menu.categories).toHaveLength(19);
  expect(menu.items).toHaveLength(117);
  for (const id of featuredMenuItemIds)
    expect(menu.items.some((i) => i.id === id)).toBe(true);
  const images = menu.items.flatMap((i) => (i.imagePath ? [i.imagePath] : []));
  expect(images).toHaveLength(108);
  for (const path of images) {
    expect(isMenuImageAsset(path)).toBe(true);
    expect(existsSync('public' + path)).toBe(true);
  }
});

it('uses the confirmed waffle price and the printed variant totals', () => {
  expect(
    menu.items
      .filter((i) => i.name.en === 'Ice Cream Waffle')
      .map((i) => i.priceVnd),
  ).toEqual([200000]);
  function totals(groupId: string) {
    return menu.items.flatMap(
      (i) =>
        i.optionGroups
          ?.filter((g) => g.id === groupId)
          .map((g) => g.choices.map((o) => (i.priceVnd + o.priceVnd) / 1000)) ??
        [],
    );
  }
  expect(totals('volume')).toEqual([
    [230, 460],
    [195, 380],
    [230, 460],
    [210, 420],
    [250, 500],
    [210, 420],
  ]);
  expect(totals('size')).toEqual([
    [70, 90],
    [80, 100],
    [80, 100],
    [85, 105],
    [85, 105],
  ]);
  expect(totals('portion')).toEqual([
    [75, 540],
    [90, 650],
    [90, 750],
    [75, 540],
  ]);
  expect(totals('beans')).toEqual([
    [70, 85],
    [80, 95],
  ]);
});
