import { chromium } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const base = 'http://127.0.0.1:3100';
const dir = 'docs/ordering-review/operations/';
mkdirSync(dir, { recursive: true });
const owner = readFileSync('.env.compose', 'utf8')
  .split(/\r?\n/)
  .find((x) => x.startsWith('NAVIDO_OWNER_KEY='))
  .split('=')[1];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  p.setDefaultTimeout(15000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const go = async (path) => {
    await p.goto(base + '/admin' + path, { waitUntil: 'domcontentloaded' });
    await p.locator('h1').first().waitFor();
  };
  const shot = async (name) => {
    await p.waitForTimeout(450);
    const width = p.viewportSize().width;
    await p.screenshot({
      path: dir + width + '-' + name + '.jpg',
      quality: 83,
    });
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      0,
      name + ' ' + width,
    );
    console.log('OK', width, name);
  };
  await go('/login');
  await shot('login');
  await p.locator('[name="username"]').fill('owner');
  await p.locator('[name="password"]').fill(owner);
  await p.getByRole('button', { name: 'Đăng nhập' }).click();
  await p.waitForURL(base + '/admin');
  await p.locator('.stats').waitFor();
  const post = async (ctx, data, status = 200, path = '/api/operations') => {
    const r = await ctx.request.post(base + path, {
      headers: { origin: base },
      data,
    });
    assert.equal(r.status(), status, data.action + ' ' + r.status());
    return r.json();
  };
  const load = () => post(p, { action: 'load' });
  const data = await load();
  assert.equal(data.me.role, 'owner');
  const product = data.items.find((i) => i.name.en === 'Avocado Coffee');
  const guest = await browser.newContext();
  await post(guest, { action: 'load' }, 401);
  await post(
    guest,
    { action: 'login', username: 'owner', password: 'invalid' },
    401,
  );
  await post(p, { action: 'item', value: { ...product, price: -1 } }, 422);
  await post(p, { action: 'item', value: product });
  await post(p, { action: 'item', value: product }, 409);
  assert.deepEqual(
    (await load()).items.find((i) => i.id === product.id).name,
    product.name,
  );
  const staff = 'qa-' + randomUUID().slice(0, 8);
  const password = randomUUID();
  const account = {
    username: staff,
    role: 'staff',
    branch: 'hung-phuoc',
    enabled: true,
    version: '',
  };
  await post(p, { action: 'account', value: account, password });
  try {
    await post(guest, { action: 'login', username: staff, password });
    const branch = await post(guest, { action: 'load' });
    assert.equal(branch.accounts.length, 0);
    assert.equal(branch.stores.length, 1);
    assert.ok(branch.orders.every((o) => o.store === 'hung-phuoc'));
    await post(guest, { action: 'item', value: product }, 403);
    await post(guest, { action: 'branch', value: branch.stores[0] }, 403);
    await post(
      guest,
      {
        action: 'transition',
        store: 'nam-quang',
        status: 'accepted',
        version: 1,
        reason: '',
        reference: 'test',
      },
      403,
    );
  } finally {
    const fresh = (await load()).accounts.find((u) => u.username === staff);
    await post(p, {
      action: 'account',
      value: { ...fresh, enabled: false },
      password: '',
    });
  }
  await post(guest, { action: 'inbox' }, 401);
  console.log('OK permissions, disabled sessions, stale versions');
  const submit = async (data, status = 200) =>
    post(guest, data, status, '/api/ordering');
  const store = 'nam-quang';
  const pickup = (await submit({ action: 'stores' })).find(
    (s) => s.id === store,
  ).slots[2];
  const order = {
    store,
    pickup,
    lines: [product, data.items.find((i) => i.name.en === 'Egg Benedict')].map(
      (i) => ({ id: i.id, picks: [], quantity: 1 }),
    ),
  };
  const estimate = await submit({ action: 'quote', ...order });
  const name = 'QA ' + randomUUID().slice(0, 6);
  const { reference } = await submit(
    {
      action: 'submit',
      ...order,
      quote: estimate.quote,
      intent: randomUUID(),
      customer: name,
      phone: '0900000000',
      note: 'Đơn thử nghiệm',
    },
    201,
  );
  const ticket = p.locator('.ticket').filter({ hasText: reference });
  for (const width of [1366, 768, 390]) {
    await p.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await go('');
    await shot('dashboard');
    await go('/orders');
    await ticket.locator(':scope > summary').click();
    await ticket.getByText('Lịch sử đơn').click();
    await shot('orders');
    await go('/menu');
    await p.getByLabel('Hiển thị', { exact: true }).selectOption('missing');
    await p.locator('.product').first().waitFor();
    assert.equal(
      await p.getByText('No Image', { exact: true }).count(),
      data.items.filter((i) => !i.image).length,
    );
    await shot('missing');
    await p.getByLabel('Hiển thị', { exact: true }).selectOption('');
    await shot('menu');
    await p
      .getByRole('link', {
        name: 'Sửa ' + data.items.find((i) => i.groups.length).name.vi,
        exact: true,
      })
      .first()
      .click();
    await p.getByRole('button', { name: 'Lưu món' }).waitFor();
    await shot('edit');
    if (width === 1366) {
      await p.getByRole('button', { name: 'Lưu món' }).click();
      await p.waitForURL(base + '/admin/menu');
    }
    for (const route of [
      '/menu/categories',
      '/menu/new',
      '/menu/preview',
      '/settings',
      '/promotions',
      '/team',
    ]) {
      await go(route);
      await shot(route.replaceAll('/', '-').slice(1));
    }
  }
  await go('/orders');
  await ticket.locator(':scope > summary').click();
  for (const label of ['Nhận đơn', 'Bắt đầu làm', 'Sẵn sàng giao', 'Đã giao'])
    await ticket.getByRole('button', { name: label, exact: true }).click();
  await ticket.waitFor({ state: 'detached' });
  const receipt = await submit({ action: 'receipt', reference });
  assert.equal(receipt.status, 'completed');
  assert.equal(receipt.payment, 'unpaid');
  await p.getByRole('button', { name: 'Đăng xuất' }).click();
  await p.waitForURL(base + '/admin/login');
  await shot('login');
  await post(p, { action: 'load' }, 401);
  assert.deepEqual(errors, []);
  console.log('PASS admin QA');
} finally {
  await browser.close();
}
