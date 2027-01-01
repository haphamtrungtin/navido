// Run on the local trial only, while no other testers are editing the menu.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const base = 'http://127.0.0.1:3100';
const password = readFileSync('.env.compose', 'utf8')
  .split(/\r?\n/)
  .find((l) => l.startsWith('NAVIDO_OWNER_KEY='))
  .split('=')[1];
let cookie = '';
async function call(data, status = 200) {
  const res = await fetch(base + '/api/operations', {
    method: 'POST',
    headers: {
      origin: base,
      cookie,
      'content-type': Buffer.isBuffer(data) ? 'image/webp' : 'application/json',
    },
    body: Buffer.isBuffer(data) ? data : JSON.stringify(data),
  });
  assert.equal(
    res.status,
    status,
    String(data.action || 'upload') + ' ' + res.status,
  );
  if (res.headers.has('set-cookie'))
    cookie = res.headers.get('set-cookie').split(';')[0];
  return res.json();
}
await call({ action: 'login', username: 'owner', password });
const load = () => call({ action: 'load' });
const snapshot = await load();
const { promo, stores, items } = snapshot;
const branch = stores[0];
try {
  await call({
    action: 'branch',
    value: { ...branch, blocked: [items[0].id], paused: true },
  });
  const current = (await load()).stores[0];
  assert.deepEqual(current.blocked, [items[0].id]);
  const res = await fetch(base + '/api/ordering', {
    method: 'POST',
    headers: { origin: base, 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'stores' }),
  });
  assert.equal(
    (await res.json()).find((s) => s.id === branch.id).slots.length,
    0,
  );
  console.log('PASS pause and stock');
} finally {
  const current = (await load()).stores[0];
  if (current.version !== branch.version)
    await call({
      action: 'branch',
      value: { ...branch, version: current.version },
    });
}
try {
  await call({ action: 'promo', value: { ...promo, enabled: false } });
  const html = await (await fetch(base + '/en/menu')).text();
  assert.ok(html.includes('Prices include VAT.'));
  assert.ok(!html.includes('Enjoy 20% off one drink per brunch dish.'));
  console.log('PASS promo disabled');
} finally {
  const current = (await load()).promo;
  if (current.version !== promo.version)
    await call({
      action: 'promo',
      value: { ...promo, version: current.version },
    });
}
await call(Buffer.from('invalid photo'), 422);
const item = items.find((i) => i.image?.endsWith('.webp') && i.published);
const photo = await call(readFileSync('public' + item.image));
try {
  await call({ action: 'item', value: { ...item, image: photo.path } });
  const html = await (await fetch(base + '/vi/menu')).text();
  assert.ok(html.includes(photo.path));
  const res = await fetch(base + photo.path);
  assert.equal(res.headers.get('content-type'), 'image/webp');
  assert.ok((await res.arrayBuffer()).byteLength > 100);
  console.log('PASS WebP upload and published menu');
} finally {
  const current = (await load()).items.find((i) => i.id === item.id);
  if (current.image === photo.path)
    await call({
      action: 'item',
      value: { ...item, version: current.version },
    });
}
await call({ action: 'logout' });
