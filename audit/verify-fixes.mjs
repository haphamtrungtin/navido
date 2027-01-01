import { chromium } from '@playwright/test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const baseURL = 'http://127.0.0.1:3101',
  b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ baseURL, viewport: { width: 390, height: 844 } }),
  issues = [];
p.setDefaultTimeout(20000);
async function check(id, fn) {
  try {
    await fn();
    console.log('PASS', id);
  } catch (e) {
    issues.push(id);
    console.log('FAIL', id, String(e).slice(0, 275));
  }
}
try {
  for (const l of ['vi', 'en', 'ko']) {
    await check('404 ' + l, async () => {
      const r = await p.goto('/' + l + '/missing-page');
      console.log(
        r.status(),
        (await p.locator('main').innerText()).slice(0, 120),
      );
      assert.equal(r.status(), 404);
      assert.equal(await p.locator('main a').count(), 2);
    });
    for (const path of ['/staff', '/checkout', '/orders/bad'])
      await check(l + path, async () => {
        let count = 0;
        const listener = (r) => {
          if (
            r.url().endsWith('/api/ordering') &&
            r.postDataJSON()?.action === 'receipt'
          )
            count++;
        };
        p.on('request', listener);
        await p.goto('/' + l + path);
        assert.ok((await p.title()).includes('NAVIDO'));
        assert.match(
          await p.locator('meta[name=robots]').first().getAttribute('content'),
          /noindex/,
        );
        if (path.includes('orders')) {
          await p.locator('main [role=alert]').waitFor();
          if (l === 'vi') await p.waitForTimeout(9000);
          console.log(
            'receipt',
            count,
            await p.locator('main [role=alert]').innerText(),
          );
          assert.equal(count, 1);
        }
        p.off('request', listener);
      });
  }
  for (const path of ['/vi/our-space', '/vi/roastery'])
    for (const width of [390, 1440])
      await check(path + width, async () => {
        await p.setViewportSize({ width, height: 900 });
        await p.goto(path);
        await p.addScriptTag({
          path: 'node_modules/.pnpm/axe-core@4.13.0/node_modules/axe-core/axe.min.js',
        });
        const v = await p.evaluate(async () =>
          (
            await axe.run({ runOnly: ['color-contrast', 'document-title'] })
          ).violations.map((x) => [x.id, x.nodes.map((n) => n.target)]),
        );
        console.log('axe', v);
        assert.equal(v.length, 0);
      });
  await check('SEO', async () => {
    const xml = await (await p.request.get('/sitemap.xml')).text();
    const links = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (x) => x[1]);
    assert.equal(links.length, 18);
    for (const url of links) {
      const u = new URL(url);
      assert.equal(u.origin, 'https://navido.example');
      const r = await p.request.get(u.pathname);
      const html = await r.text();
      assert.equal(r.status(), 200);
      assert.ok(html.includes('rel="canonical" href="' + url + '"'));
      assert.ok((html.match(/hreflang=/gi) || []).length >= 3);
      assert.ok(html.includes('property="og:image"'));
    }
    assert.equal(
      (
        await p.request.get(
          '/images/navido/space/navido_space_warm_dining_corner_02.webp',
        )
      ).status(),
      200,
    );
  });
  await check('phone', async () => {
    await p.setViewportSize({ width: 390, height: 844 });
    await p.goto('/vi/menu');
    await p.waitForTimeout(900);
    await p
      .locator('[data-menu-item]')
      .filter({
        has: p.getByRole('heading', { name: 'Avocado Coffee', exact: true }),
      })
      .locator('button')
      .first()
      .click();
    await p.waitForTimeout(400);
    await p.goto('/vi/checkout');
    await p.locator('[name=branch]').first().check();
    await p.locator('select').selectOption({ index: 2 });
    await p.fill('[name=customer]', 'QA');
    await p.fill('[name=phone]', '123');
    await p.locator('form button').last().click();
    await p.waitForTimeout(800);
    assert.equal(
      await p.locator('[name=phone]').getAttribute('aria-invalid'),
      'true',
    );
    assert.match(await p.locator('#phone-help').innerText(), /Nhập/);
    const rect = await p.locator('[name=phone]').boundingBox();
    assert.ok(rect.y >= 80 && rect.y < 700);
    await p.screenshot({ path: 'audit/phone-after.jpg' });
  });
} finally {
  await b.close();
}
if (issues.length) process.exitCode = 1;
