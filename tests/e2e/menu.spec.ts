import { expect, test } from '@playwright/test';

import catalog from '../../src/features/menu/data/print-menu.json' with { type: 'json' };
const locales = [
  { code: 'vi', title: 'Thực đơn' },
  { code: 'en', title: 'Menu' },
  { code: 'ko', title: '메뉴' },
] as const;

for (const locale of locales) {
  test(`renders the normalized menu for ${locale.code}`, async ({ page }) => {
    const response = await page.goto(`/${locale.code}/menu`);

    expect(response?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', locale.code);
    await expect(
      page.getByRole('heading', { level: 1, name: locale.title }),
    ).toHaveCount(1);
    const items = page.locator('[data-menu-item]');
    const published = catalog.items;
    await expect(items).toHaveCount(published.length);
    await expect(page.locator('[data-menu-category]')).toHaveCount(
      catalog.categories.length,
    );
    const names = await items
      .locator('[data-menu-item-name]')
      .allTextContents();
    expect(names.map((x) => x.trim()).sort()).toEqual(
      published.map((i) => i.name[locale.code]).sort(),
    );
    await expect(page.getByRole('searchbox')).toBeVisible();
    const first = items.first().locator('[data-item-link]');
    await first.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(first).toBeFocused();
  });
}
test('keeps long menu item labels within their rows', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/en/menu');

  const overflow = await page
    .locator('[data-menu-item-name]')
    .evaluateAll((labels) =>
      labels.some((label) => label.scrollWidth > label.clientWidth + 1),
    );

  expect(overflow).toBe(false);
});

test('mobile gallery, category anchors and filters', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/en/menu');
  const nav = page.locator('[data-menu-mobile-category-nav]');
  await expect(nav).toBeVisible();
  await expect(page.locator('[data-menu-desktop-category-nav]')).toBeHidden();
  for (const id of ['signature', 'brew-coffee', 'brunch']) {
    const link = nav.locator('a[href="#' + id + '"]');
    await link.click();
    await expect(
      page.locator('#' + id + ' [data-menu-item]').first(),
    ).toBeInViewport();
  }
  await page.getByRole('searchbox').fill('Avocado Coffee');
  await expect(page.locator('[data-menu-item]')).toHaveCount(1);
  await expect(page.locator('[data-menu-item] img')).toHaveAttribute(
    'alt',
    'Avocado Coffee',
  );
});
