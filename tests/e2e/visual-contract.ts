import { expect, test } from '@playwright/test';
import menu from '../../src/features/menu/data/print-menu.json' with { type: 'json' };

const pages = {
  home: {
    path: '',
    sections: [
      '[data-home-section=hero]',
      '[data-home-section=signature-highlights]',
      '[data-home-section=introduction]',
      '#stores',
    ],
  },
  menu: {
    path: '/menu',
    sections: [
      'input[type=search]',
      '[data-menu-category=seasonal]',
      '[data-menu-category=signature]',
      '[data-menu-category=brunch]',
    ],
  },
  'our-space': {
    path: '/our-space',
    sections: [
      '[data-space-section=hero]',
      '[data-space-story]',
      '[data-space-callout]',
    ],
  },
  roastery: {
    path: '/roastery',
    sections: [
      '[data-roastery-section=hero]',
      '[data-roastery-section=process]',
      '[data-roastery-section=origins]',
      '#stores',
    ],
  },
  visit: { path: '/visit', sections: ['main h1', 'main img', '#stores'] },
};

export function verifyLayout(name: keyof typeof pages) {
  const { path, sections } = pages[name];
  for (const locale of ['vi', 'en', 'ko'])
    for (const [width, height] of [
      [1440, 900],
      [768, 1024],
      [390, 844],
    ] as const) {
      test(locale + ' ' + name + ' ' + width, async ({ page }, info) => {
        await page.setViewportSize({ width, height });
        const response = await page.goto('/' + locale + path);
        expect(response?.status()).toBe(200);
        await expect(page.locator('html')).toHaveAttribute('lang', locale);
        await expect(page.locator('main h1')).toHaveCount(1);
        const bar = page.getByTestId('mobile-conversion-bar');
        await expect(bar).toBeVisible({ visible: width < 1024 });
        await expect(
          page
            .locator('header nav')
            .first()
            .locator('..')
            .locator('a[href$="/visit#stores"]'),
        ).toBeVisible({ visible: width >= 1024 });
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(
            Array.from(document.querySelectorAll('main img'), (element) => {
              const img = element as HTMLImageElement;
              img.loading = 'eager';
              return img.decode();
            }),
          );
        });
        let previous = -1;
        for (const selector of sections) {
          const section = page.locator(selector).first();
          await expect(section).toBeVisible();
          const rect = await section.boundingBox();
          expect(rect!.width).toBeGreaterThan(0);
          expect(rect!.x).toBeGreaterThanOrEqual(-1);
          expect(rect!.x + rect!.width).toBeLessThanOrEqual(width + 1);
          if (name !== 'visit' || selector !== 'main img') {
            expect(rect!.y).toBeGreaterThanOrEqual(previous);
            previous = rect!.y;
          }
        }
        if (name === 'home') {
          const features = page.locator('[data-home-highlight] a');
          await expect(features).toHaveCount(3);
          for (const feature of await features.all()) {
            await expect(feature).toHaveAttribute(
              'href',
              new RegExp('^/' + locale + '/menu#item-.+'),
            );
            await expect(feature.locator('img')).toBeVisible();
          }
        }
        if (name === 'our-space') {
          const stories = page.locator('[data-space-story]');
          await expect(stories).toHaveCount(4);
          for (const [index, story] of (await stories.all()).entries()) {
            const photo = await story.locator('img').boundingBox();
            const heading = await story.locator('h2').boundingBox();
            if (width < 768) {
              expect(photo!.y + photo!.height).toBeLessThanOrEqual(heading!.y);
            } else {
              expect(photo!.x < heading!.x).toBe(index % 2 === 0);
            }
          }
        }
        if (name === 'roastery') {
          await expect(
            page.locator('[data-roastery-section="process"] ol li'),
          ).toHaveCount(3);
          await expect(
            page.locator('[data-roastery-hero-image] img'),
          ).toHaveCSS('object-fit', 'cover');
        }
        if (name === 'menu') {
          await expect(page.locator('[data-menu-category]')).toHaveCount(
            menu.categories.length,
          );
          await expect(page.locator('[data-menu-item]')).toHaveCount(
            menu.items.length,
          );
          await expect(
            page.locator('[data-menu-mobile-category-nav]'),
          ).toBeVisible({ visible: width < 1024 });
          const grid = page.locator('[data-menu-category] ul').first();
          expect(
            await grid.evaluate(
              (g) => getComputedStyle(g).gridTemplateColumns.split(' ').length,
            ),
          ).toBe(width < 768 ? 2 : 3);
        }
        if (sections.includes('#stores')) {
          const stores = page.locator('#stores article');
          await expect(stores).toHaveCount(2);
          const first = await stores.first().boundingBox(),
            last = await stores.last().boundingBox();
          expect(
            width < 768 ? last!.y - first!.y : last!.x - first!.x,
          ).toBeGreaterThan(100);
        }
        const metrics = await page.evaluate(() => ({
          width: document.documentElement.scrollWidth,
          overflow: [
            ...document.querySelectorAll<HTMLElement>(
              'main h1,main h2,main h3,main p,main button',
            ),
          ]
            .filter(
              (el) =>
                !el.closest('.sr-only') &&
                el.clientWidth &&
                el.scrollWidth > el.clientWidth + 1,
            )
            .map((el) => el.innerText),
          images: [
            ...document.querySelectorAll<HTMLImageElement>('main img'),
          ].map((img) => img.naturalWidth),
          clearance:
            (document
              .querySelector('[data-testid="mobile-conversion-bar"]')
              ?.getBoundingClientRect().top ?? 0) +
            document.documentElement.scrollHeight -
            innerHeight -
            ([...document.querySelectorAll('footer a')]
              .at(-1)
              ?.getBoundingClientRect().bottom ?? 0),
        }));
        expect(metrics.width).toBeLessThanOrEqual(width);
        expect(metrics.overflow).toEqual([]);
        expect(metrics.images.length).toBeGreaterThan(0);
        expect(metrics.images.every((n) => n > 0)).toBe(true);
        if (width < 1024) expect(metrics.clearance).toBeGreaterThanOrEqual(0);
        await info.attach('layout', {
          body: JSON.stringify(metrics),
          contentType: 'application/json',
        });
        const image = await page.screenshot({
          path: info.outputPath('page.jpg'),
          fullPage: true,
          quality: 78,
          animations: 'disabled',
        });
        expect(image.byteLength).toBeGreaterThan(10000);
      });
    }
}
