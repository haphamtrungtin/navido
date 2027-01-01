import { expect, test } from '@playwright/test';
import { stores } from '../../src/lib/stores';
for (const locale of ['vi', 'en', 'ko']) {
  test('verifies both locations on visit in ' + locale, async ({ page }) => {
    const response = await page.goto('/' + locale + '/visit');
    expect(response?.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('main h1')).toHaveCount(1);
    await expect(page.locator('#stores article')).toHaveCount(stores.length);
    for (const store of stores) {
      const card = page
        .locator('#stores article')
        .filter({ hasText: store.name });
      await expect(card).toContainText(store.address);
      if (store.hours) await expect(card).toContainText(store.hours);
      await expect(
        card.locator('a[href="' + store.call + '"]').last(),
      ).toContainText(store.phone);
      const map = card.locator('a[href="' + store.maps + '"]');
      await expect(map).toHaveAttribute('target', '_blank');
      await expect(map).toHaveAttribute('rel', 'noreferrer');
    }
    await expect(page.locator('main img')).toHaveCount(1);
    await expect(page.locator('main a[href="#stores"]')).toBeVisible();
  });
}
