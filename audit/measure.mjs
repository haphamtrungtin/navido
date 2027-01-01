import { chromium } from '@playwright/test';
import fs from 'node:fs';
const b = await chromium.launch({ channel: 'chrome' }),
  base = 'http://127.0.0.1:3101';
try {
  for (const path of ['/vi/menu'])
    for (const mobile of [false, true])
      for (let n = 1; n <= 3; n++) {
        const p = await b.newPage({
          viewport: mobile
            ? { width: 390, height: 844 }
            : { width: 1440, height: 900 },
          isMobile: mobile,
          hasTouch: mobile,
        });
        const c = await p.context().newCDPSession(p);
        if (mobile) {
          await c.send('Network.enable');
          await c.send('Network.emulateNetworkConditions', {
            offline: false,
            latency: 100,
            downloadThroughput: 500000,
            uploadThroughput: 200000,
          });
          await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        }
        await p.addInitScript(() => {
          window.metrics = { cls: 0, lcp: null, tbtProxy: 0 };
          for (const type of [
            'largest-contentful-paint',
            'layout-shift',
            'longtask',
          ])
            new PerformanceObserver((l) => {
              for (let e of l.getEntries()) {
                if (type === 'largest-contentful-paint')
                  metrics.lcp = e.startTime;
                else if (type === 'layout-shift' && !e.hadRecentInput)
                  metrics.cls += e.value;
                else if (type === 'longtask')
                  metrics.tbtProxy += Math.max(0, e.duration - 50);
              }
            }).observe({ type, buffered: true });
        });
        for (const cache of ['cold', 'warm']) {
          try {
            await p.goto(base + path, { timeout: 60000 });
            await p.waitForTimeout(1200);
            const data = await p.evaluate(() => {
              const nav = performance.getEntriesByType('navigation')[0],
                res = performance.getEntriesByType('resource');
              return {
                ...metrics,
                ttfb: nav.responseStart,
                fcp: performance.getEntriesByName('first-contentful-paint')[0]
                  ?.startTime,
                bytes: res.reduce(
                  (s, r) => s + r.transferSize,
                  nav.transferSize,
                ),
                js: res
                  .filter((r) => r.name.includes('.js'))
                  .reduce((s, r) => s + r.transferSize, 0),
                top: res
                  .sort((a, b) => b.transferSize - a.transferSize)
                  .slice(0, 4)
                  .map((r) => [decodeURIComponent(r.name), r.transferSize]),
                heap: performance.memory?.usedJSHeapSize,
              };
            });
            fs.appendFileSync(
              'audit/performance-after.jsonl',
              JSON.stringify({ path, mobile, n, cache, ...data }) + '\n',
            );
          } catch (e) {
            console.log(String(e));
          }
        }
        await p.close();
      }
} finally {
  await b.close();
}
