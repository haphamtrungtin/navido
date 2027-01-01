import https from 'node:https';
import http from 'node:http';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from '@playwright/test';
const folder = 'test-results/uat/',
  baseURL = 'https://navido.example';
const proxy = https.createServer(
  {
    key: fs.readFileSync(folder + 'key.pem'),
    cert: fs.readFileSync(folder + 'cert.pem'),
  },
  (req, res) => {
    if (req.headers.host !== 'navido.example') {
      res.writeHead(403);
      res.end();
      return;
    }
    const out = http.request(
      {
        hostname: '127.0.0.1',
        port: 3115,
        method: req.method,
        path: req.url,
        headers: { ...req.headers, 'x-forwarded-proto': 'https' },
      },
      (r) => {
        res.writeHead(r.statusCode, r.headers);
        r.pipe(res);
      },
    );
    out.on('error', () => {
      res.writeHead(502);
      res.end();
    });
    req.pipe(out);
  },
);
await new Promise((ok) => proxy.listen(3443, '127.0.0.1', ok));
const b = await chromium.launch({
  channel: 'chrome',
  args: [
    '--host-resolver-rules=MAP navido.example:443 127.0.0.1:3443',
    '--no-proxy-server',
  ],
});
const opts = { baseURL, ignoreHTTPSErrors: true };
try {
  const a = await b.newPage(opts);
  await a.goto('/admin/login');
  await a.fill('[name=username]', 'owner');
  await a.fill(
    '[name=password]',
    fs
      .readFileSync(folder + '.env.trial', 'utf8')
      .match(/NAVIDO_OWNER_KEY=(\w+)/)[1],
  );
  await a.locator('form button').click();
  await a.locator('.stats').waitFor();
  assert.ok(
    (await a.context().cookies()).some(
      (c) =>
        c.name === 'navido_ops' &&
        c.secure &&
        c.httpOnly &&
        c.sameSite === 'Strict',
    ),
  );
  console.log('PASS HTTPS admin session');
  await a.goto('/admin/orders');
  for (const reject of [false, true]) {
    const p = await b.newPage({
      ...opts,
      viewport: { width: 390, height: 844 },
    });
    await p.goto('/vi/menu');
    await p.waitForTimeout(700);
    await p
      .locator('[data-menu-item]')
      .filter({
        has: p.getByRole('heading', { name: 'Avocado Coffee', exact: true }),
      })
      .locator('button')
      .click();
    await p.waitForTimeout(450);
    await p.goto('/vi/checkout');
    await p.locator('[name=branch]').first().check();
    await p.locator('select').selectOption({ index: 4 });
    await p.fill('[name=customer]', 'UAT test');
    await p.fill('[name=phone]', '0900000000');
    await p.locator('form button').last().dblclick();
    await p.waitForURL('**/orders/**');
    assert.ok(
      (await p.context().cookies()).some(
        (c) => c.name === 'navido_guest' && c.secure && c.httpOnly,
      ),
    );
    const ref = p.url().split('/').pop(),
      ticket = a.locator('.ticket').filter({ hasText: ref });
    await ticket.locator('summary').first().click();
    console.log('PASS counter received', ref);
    if (reject) {
      await ticket
        .getByRole('button', { name: 'Từ chối', exact: true })
        .click();
      await ticket.locator('form input,form textarea').first().fill('QA');
      await ticket.locator('form button:not([type=button])').last().click();
      await p.getByText('QA', { exact: true }).waitFor();
      console.log('PASS reject');
    } else {
      for (const label of [
        'Nhận đơn',
        'Bắt đầu làm',
        'Sẵn sàng giao',
        'Đã giao',
      ])
        await ticket.getByRole('button', { name: label, exact: true }).click();
      await p.getByText('Đã nhận món', { exact: true }).waitFor();
      await a
        .getByLabel('Trạng thái', { exact: true })
        .selectOption('completed');
      await ticket.locator('summary').first().click();
      a.once('dialog', (d) => d.accept());
      await ticket.getByRole('button', { name: 'Đối soát thử' }).click();
      await ticket.getByText('Đã đối soát thử').waitFor();
      console.log('PASS completed and reconciled');
      await a.getByLabel('Trạng thái', { exact: true }).selectOption('open');
    }
    await p.close();
  }
} finally {
  await b.close();
  proxy.close();
}
