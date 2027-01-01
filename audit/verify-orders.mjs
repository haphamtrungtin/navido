import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const baseURL = 'http://127.0.0.1:3101',
  b = await chromium.launch({ channel: 'chrome' }),
  p = await b.newPage({ baseURL }),
  g = await b.newContext({ baseURL });
const call = async (page, action, data = {}, status = 200) => {
  const r = await page.request.post('/api/operations', {
    headers: { origin: baseURL },
    data: { action, ...data },
  });
  assert.equal(r.status(), status, action + ' ' + r.status());
  return r.json();
};
try {
  await call(p, 'login', {
    username: 'owner',
    password: readFileSync('test-results/verify/.env.trial', 'utf8').match(
      /NAVIDO_OWNER_KEY=(\w+)/,
    )[1],
  });
  const filters = { day: '', q: '', store: '', page: 1, filter: 'completed' };
  const all = await call(p, 'orders', filters);
  assert.equal(all.orders.length, 50);
  assert.ok(all.more);
  let last = await call(p, 'orders', { ...filters, page: 5 });
  assert.ok(last.orders.length > 0);
  const ref = last.orders.at(-1).reference;
  const {
    orders: [ticket],
  } = await call(p, 'orders', { ...filters, q: ref });
  assert.equal(ticket.reference, ref);
  console.log('PASS 201+, page 5, lookup', ref);
  const acct = {
      username: 'verify-' + crypto.randomUUID().slice(0, 6),
      branch: ticket.store === 'nam-quang' ? 'hung-phuoc' : 'nam-quang',
      version: '',
      role: 'manager',
      enabled: true,
    },
    password = crypto.randomUUID();
  await call(p, 'account', { value: acct, password });
  await call(g, 'login', { username: acct.username, password });
  assert.equal(
    (await call(g, 'orders', { ...filters, q: ref })).orders.length,
    0,
  );
  console.log('PASS branch isolation');
  await p.goto('/admin/orders');
  await p.getByLabel('Trạng thái', { exact: true }).selectOption('completed');
  await p.getByLabel('Tìm đơn').fill(ref);
  const card = p.locator('.ticket').filter({ hasText: ref });
  await card.locator('summary').first().click();
  p.once('dialog', (d) => d.accept());
  await card.getByRole('button', { name: 'Đối soát thử' }).click();
  await card.getByText('Đã đối soát thử').waitFor({ timeout: 16000 });
  assert.equal(
    (await call(p, 'orders', { ...filters, q: ref })).orders[0].reconciled,
    true,
  );
  console.log('PASS simulated reconciliation in browser');
} finally {
  await b.close();
}
