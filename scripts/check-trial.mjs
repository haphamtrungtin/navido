import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import data from '../src/features/menu/data/print-menu.json' with { type: 'json' };
// Local-only QA. Creates synthetic orders in the isolated test project.
const base = 'http://127.0.0.1:3100';
const env = Object.fromEntries(
  readFileSync('.env.compose', 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((l) => l.split('=')),
);
function session() {
  let cookie = '';
  return async function request(action, payload = {}, expected = 200) {
    const res = await fetch(base + '/api/ordering', {
      method: 'POST',
      headers: { origin: base, 'content-type': 'application/json', cookie },
      body: JSON.stringify({ action, ...payload }),
    });
    const value = res.headers.get('set-cookie');
    if (value) cookie = value.split(';')[0];
    assert.ok(
      [expected].flat().includes(res.status),
      action + ' received ' + res.status + ' expected ' + expected,
    );
    return res.json();
  };
}
const customer = session(),
  other = session(),
  nq = session(),
  hp = session();
const stores = await customer('stores');
const line = (name) => ({
  id: data.items.find((i) => i.name.en === name).id,
  quantity: 1,
  picks: [],
});
const sample = {
  store: 'nam-quang',
  pickup: stores.find((s) => s.id === 'nam-quang').slots[2],
  lines: [line('Avocado Coffee'), line('Egg Benedict')],
};
const estimate = await customer('quote', sample);
assert.equal(estimate.summary.total, 296000);
await customer('quote', { ...sample, lines: [line('Café Latte')] }, 409);
await customer(
  'quote',
  { ...sample, lines: [{ ...line('Avocado Coffee'), quantity: -1 }] },
  422,
);
await customer('quote', { ...sample, pickup: '2020-01-01T00:00:00.000Z' }, 409);
await customer('quote', { ...sample, total: 1 }, 422);
const payload = {
  ...sample,
  quote: estimate.quote,
  intent: randomUUID(),
  customer: 'TEST QA',
  phone: '0900000000',
  note: 'Test only',
};
await customer('submit', { ...payload, quote: '0'.repeat(64) }, 409);
await customer('submit', { ...payload, phone: 'x' }, 422);
const [a, b] = await Promise.all([
  customer('submit', payload, [200, 201]),
  customer('submit', payload, [200, 201]),
]);
assert.equal(a.reference, b.reference);
const { reference } = a;
assert.equal(
  (await customer('recover', { intent: payload.intent })).reference,
  reference,
);
await customer('submit', { ...payload, note: 'different' }, 409);
await other('stores');
await other('receipt', { reference }, 404);
await other('inbox', {}, 401);
await nq('login', { key: env.STAFF_NQ });
await hp('login', { key: env.STAFF_HP });
assert.ok((await nq('inbox')).tickets.some((t) => t.reference === reference));
assert.ok(!(await hp('inbox')).tickets.some((t) => t.reference === reference));
const change = { reference, status: 'accepted', version: 1, reason: '' };
await hp('transition', change, 404);
await nq('transition', { ...change, status: 'completed' }, 409);
await nq('transition', change);
await nq('transition', change, 409);
for (const [i, status] of ['preparing', 'ready', 'completed'].entries())
  await nq('transition', { ...change, version: i + 2, status });
const receipt = await customer('receipt', { reference });
assert.equal(receipt.status, 'completed');
assert.equal(receipt.payment, 'unpaid');
assert.equal(receipt.summary.total, 296000);
const second = await customer(
  'submit',
  { ...payload, intent: randomUUID() },
  201,
);
await nq('transition', {
  reference: second.reference,
  version: 1,
  status: 'rejected',
  reason: 'QA',
});
assert.equal((await customer('receipt', second)).status, 'rejected');
await nq('logout');
await nq('inbox', {}, 401);
console.log(
  'PASS: prices, validation, concurrency, session recovery, isolation, transitions, rejection and logout',
);
