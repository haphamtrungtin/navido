import { chromium } from '@playwright/test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import data from '../src/features/menu/data/print-menu.json' with { type: 'json' };
const dir = 'docs/ordering-review/implementation/';
fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true });
async function test(locale, width) {
  const m = width < 600,
    tag = locale + '-' + (m ? 'm' : width === 768 ? 'tablet' : 'd');
  const p = await b.newPage({
    viewport: { width, height: m ? 844 : width === 768 ? 1024 : 900 },
    isMobile: m,
    hasTouch: width < 1000,
    locale: 'vi-VN',
  });
  const wait = (ms) => p.waitForTimeout(ms),
    log = (...args) => console.log(tag, ...args),
    go = (url) =>
      p.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 }),
    shot = async (n, t = 350) => {
      await wait(t);
      await p.screenshot({ path: dir + tag + '-' + n + '.jpg', quality: 82 });
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        ),
        0,
      );
    },
    txt = () => p.locator('body').innerText();
  try {
    const url = 'http://127.0.0.1:3100/' + locale;
    p.setDefaultTimeout(13000);
    p.on('pageerror', (e) => log('page error', e.message.slice(0, 160)));
    p.on('response', (r) => {
      if (r.status() >= 400) log(r.status(), r.url().slice(0, 75));
    });
    await go(url + '/menu');
    await wait(1150);
    await shot('menu');
    const row = (name) =>
      p
        .locator('[data-menu-item]')
        .filter({ has: p.getByRole('heading', { name, exact: true }) });
    const add = (name) => row(name).locator('button');
    const { items } = data;
    for (const name of ['Egg Benedict', 'Avocado Coffee'])
      await add(items.find((i) => i.name.en === name).name[locale]).click();
    await wait(650);
    await p
      .locator('button[aria-haspopup=dialog]')
      .filter({ has: p.locator('svg') })
      .first()
      .click();
    await shot('basket');
    await p.locator('dialog[open] a[href$=checkout]').click();
    await p.locator('input[name=branch]').first().waitFor();
    await shot('checkout');
    await p.locator('input[name=branch]').nth(1).check();
    await p.locator('select').selectOption({ index: 5 });
    await p.fill('[name=customer]', 'Demo ' + locale);
    await p.fill('[name=phone]', '0900000000');
    await p.fill('[name=note]', 'QA');
    await wait(550);
    await shot('review');
    assert.equal(await p.locator('form button').last().isEnabled(), true);
    log(
      'overflow',
      await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    );
    await p.locator('form button').last().click();
    await p.waitForURL('**/orders/**');
    await p.locator('main h1').waitFor();
    await shot('received');
    const ref = p.url().split('/').pop();
    log(ref, (await txt()).slice(0, 320));
    if (locale === 'vi') {
      const staff = await b.newPage({ viewport: { width: 1440, height: 900 } });
      staff.setDefaultTimeout(13000);
      await staff.goto(url + '/staff');
      const token = fs
        .readFileSync('.env.compose', 'utf8')
        .match(/STAFF_NQ=([a-f0-9]+)/)[1];
      assert.equal(new URL(staff.url()).origin, 'http://127.0.0.1:3100');
      await staff.fill('input[name=key]', token);
      await staff.locator('form button').click();
      const ticket = staff.locator('article').filter({ hasText: ref });
      await ticket.waitFor();
      await staff.screenshot({
        path: dir + 'branch-' + (m ? 'm' : 'd') + '-inbox.jpg',
      });
      for (const word of ['Tiếp nhận', 'Bắt đầu làm', 'Báo sẵn sàng'])
        await ticket.getByText(word, { exact: true }).click();
      await p.getByText('Sẵn sàng nhận món', { exact: true }).waitFor();
      await shot('ready');
      await ticket.getByText('Đã giao món', { exact: true }).click();
      await p.getByText('Đã nhận món', { exact: true }).waitFor();
      await shot('completed');
      await staff.close();
      log('complete');
    }
  } catch (e) {
    await p.screenshot({ path: '.next/trial-failure.jpg' });
    throw e;
  } finally {
    await p.close();
  }
}
try {
  await test('vi', 390);
  await test('vi', 1440);
  await test('ko', 390);
  await test('en', 768);
} finally {
  await b.close();
}
