import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'chrome' }),
  p = await b.newPage();
try {
  for (const path of ['/vi/menu', '/vi/about'])
    for (const width of [1440, 768, 390]) {
      await p.setViewportSize({ width, height: 900 });
      await p.goto('http://127.0.0.1:3100' + path);
      await p.waitForTimeout(450);
      console.log(
        path,
        width,
        await p.evaluate(() => {
          const els = [
            ...document.querySelectorAll(
              'main h1,main h2,main h3,main p,main button,main a, main li',
            ),
          ];
          const over = () =>
            els
              .filter((x) => x.clientWidth && x.scrollWidth > x.clientWidth + 1)
              .map((x) => [
                x.outerHTML.slice(0, 84),
                x.clientWidth,
                x.scrollWidth,
                getComputedStyle(x).overflow,
              ]);
          const before = over();
          document
            .querySelectorAll('[data-menu-item]')
            .forEach((el) => (el.style.contentVisibility = 'visible'));
          const after = over();
          const about = [
            ...document.querySelectorAll('[data-about-section]'),
          ].map((s) => [
            getComputedStyle(s).paddingTop,
            ...[...s.querySelectorAll('[data-about-copy],img,h1')].map((x) => {
              const r = x.getBoundingClientRect();
              return [
                Math.round(r.x),
                Math.round(r.width),
                Math.round(r.height),
              ];
            }),
          ]);
          return JSON.stringify({
            before: before.length,
            after: after.length,
            example: before[0],
            real: after[0],
            about,
          });
        }),
      );
    }
} finally {
  await b.close();
}
