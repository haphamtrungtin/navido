import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';
import menu from '../src/features/menu/data/print-menu.json' with { type: 'json' };

const base = 'http://127.0.0.1:' + (process.env.NAVIDO_PORT || '3100');
const images = new Set();
for (const locale of ['vi', 'en', 'ko']) {
  const response = await fetch(base + '/' + locale + '/menu');
  assert.equal(response.status, 200);
  const doc = new JSDOM(await response.text()).window.document;
  const formatter = new Intl.NumberFormat(
    { vi: 'vi-VN', en: 'en-US', ko: 'ko-KR' }[locale],
    { style: 'currency', currency: 'VND', maximumFractionDigits: 0 },
  );
  assert.equal(
    doc.querySelectorAll('[data-menu-item]').length,
    menu.items.length,
  );
  for (const category of menu.categories) {
    const rows = doc
      .getElementById(category.id)
      .querySelectorAll('[data-menu-item]');
    const items = menu.items.filter((i) => i.categoryId === category.id);
    assert.equal(rows.length, items.length);
    items.forEach((item, index) => {
      const row = rows[index];
      const content = row.textContent;
      assert.ok(row.querySelector('button[data-add-item]'), item.id);
      const missingLabel = {
        vi: 'Chưa có ảnh',
        en: 'No Image',
        ko: '사진 준비 중',
      }[locale];
      assert.equal(content.includes(missingLabel), !item.imagePath, item.id);
      assert.equal(row.querySelectorAll('img').length, item.imagePath ? 1 : 0);
      assert.equal(
        row.querySelector('a').hash,
        '#item-' + encodeURIComponent(item.id),
      );
      for (const value of [
        item.name[locale],
        item.description[locale],
        formatter.format(item.priceVnd),
      ])
        assert.ok(content.includes(value), item.id + ' ' + value);
      if (item.imagePath) {
        assert.equal(
          row.querySelector('img').getAttribute('src'),
          item.imagePath,
        );
        images.add(item.imagePath);
      }
      for (const group of item.optionGroups || [])
        for (const choice of group.choices) {
          assert.ok(content.includes(choice.name[locale]));
          if (choice.priceVnd)
            assert.ok(
              content.includes(
                formatter.format(
                  (group.minSelections ? item.priceVnd : 0) + choice.priceVnd,
                ),
              ),
            );
        }
    });
  }
  for (const route of [
    '',
    '/menu',
    '/about',
    '/our-space',
    '/roastery',
    '/visit',
  ]) {
    const path = '/' + locale + route;
    let page = doc;
    if (route !== '/menu') {
      const res = await fetch(base + path);
      assert.equal(res.status, 200, path);
      page = new JSDOM(await res.text()).window.document;
    }
    for (const phone of ['+84765657635', '+84368979361']) {
      assert.ok(page.querySelector('a[href="tel:' + phone + '"]'), path);
    }
    assert.doesNotMatch(page.body.textContent, /scenic valley/i, path);
    if (['', '/roastery', '/visit'].includes(route)) {
      const maps = page.querySelectorAll('#stores a[href*="maps"]');
      assert.equal(new Set(Array.from(maps, (a) => a.href)).size, 2, path);
    }
    if (route === '' || route === '/roastery') {
      const links = page.querySelectorAll('main a[href*="#item-"]');
      assert.equal(links.length, route === '' ? 3 : 5, path);
      for (const link of links) {
        const href = link.getAttribute('href');
        const hash = href.slice(href.indexOf('#'));
        assert.equal(href, '/' + locale + '/menu' + hash);
        assert.ok(
          doc.querySelector('[data-menu-item] a[href="' + hash + '"]'),
          href,
        );
      }
    }
  }
  console.log(
    locale,
    menu.items.length,
    'items, 6 pages and 8 item links checked',
  );
}
for (const path of images) {
  const res = await fetch(base + path, { method: 'HEAD' });
  assert.equal(res.status, 200, path);
  assert.ok(res.headers.get('content-type').startsWith('image/'));
}
console.log(images.size, 'images checked');
for (const [path, status] of [
  ['/admin/login', 200],
  ['/vi/checkout', 200],
  ['/vi/staff', 200],
  ['/api/admin/health', 404],
]) {
  const res = await fetch(base + path);
  console.log(path, res.status);
  assert.equal(res.status, status);
}
