// node --test test/pages.test.js : the same page in real browsers. ENGINES=chromium,webkit,firefox and CHROME=/path are optional.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import * as playwright from 'playwright';

const ROOT = path.resolve(import.meta.dirname, '..');
const TYPES = { '.html': 'text/html;charset=utf-8', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  try {
    const f = path.join(ROOT, path.normalize(new URL(q.url, 'http://x').pathname));
    r.setHeader('content-type', TYPES[path.extname(f)] ?? 'application/octet-stream');
    r.end(readFileSync(f));
  } catch {
    r.statusCode = 404;
    r.end();
  }
});
before(() => new Promise((ok) => server.listen(0, '127.0.0.1', ok)));
after(() => server.close());

for (const engine of (process.env.ENGINES ?? 'chromium').split(',')) {
  describe(engine, () => {
    let browser;
    let page;
    before(async () => {
      browser = await playwright[engine].launch(engine === 'chromium' && process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {});
      page = await browser.newPage({ viewport: { width: 480, height: 2000 }, deviceScaleFactor: 2 });
      await page.goto(`http://127.0.0.1:${server.address().port}/test/page.html`);
      await page.waitForFunction(() => document.title === 'ready');
      await page.waitForTimeout(200);
    });
    after(() => browser?.close());

    test('every line of a paragraph but the last reaches both edges', async () => {
      const rows = await page.evaluate(() =>
        ['p', 'q', 's'].map((id) => {
          const el = document.getElementById(id);
          const box = el.getBoundingClientRect();
          const r = document.createRange();
          const drawn = el.querySelector('[aria-hidden]:not(.kashida)') ?? el;
          r.selectNodeContents(drawn);
          const lines = [];
          for (const b of r.getClientRects()) {
            if (b.width < 1) continue;
            const y = b.top + b.height / 2;
            const l = lines.find((q) => Math.abs(q.y - y) < 14) ?? lines[lines.push({ y, left: 1e9, right: -1e9 }) - 1];
            l.left = Math.min(l.left, b.left);
            l.right = Math.max(l.right, b.right);
          }
          return lines.map((l) => [l.left - box.left, box.right - l.right]);
        }),
      );
      for (const lines of rows) {
        assert.ok(lines.length > 2);
        for (const [left, right] of lines.slice(0, -1)) assert.ok(Math.abs(left) < 1 && Math.abs(right) < 1, `${left} ${right}`);
      }
    });

    test('there are strokes, and no word is broken over two lines', async () => {
      const seen = await page.evaluate(() =>
        [...document.querySelectorAll('.kashida')].map((k) => {
          const r = document.createRange();
          const y = (n, from, to) => {
            r.setStart(n, from);
            r.setEnd(n, to);
            const b = r.getBoundingClientRect();
            return b.top + b.height / 2;
          };
          const a = k.previousSibling;
          const b = k.nextSibling;
          return Math.abs(y(a, a.data.length - 2, a.data.length - 1) - y(b, 1, 2));
        }),
      );
      assert.ok(seen.length >= 6, String(seen.length));
      for (const d of seen) assert.ok(d < 6, String(d));
    });

    // WebKit's build for Windows sets Arabic letters at wrong heights, with or without this library: nothing to learn there.
    const crooked = engine === 'webkit' && process.platform === 'win32';
    test('the ink runs through every stroke without a gap', { skip: crooked }, async () => {
      const strokes = await page.evaluate(() => [...document.querySelectorAll('.kashida')].map((i) => { const b = i.getBoundingClientRect(); return { x: b.left - 4, y: b.top + scrollY, width: b.width + 8, height: b.height }; }));
      for (const clip of strokes) {
        const shot = await page.screenshot({ clip });
        const empty = await page.evaluate(async (data) => {
          const im = new Image();
          im.src = `data:image/png;base64,${data}`;
          await im.decode();
          const c = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height });
          const g = c.getContext('2d');
          g.drawImage(im, 0, 0);
          const d = g.getImageData(0, 0, c.width, c.height).data;
          let n = 0;
          for (let x = 0; x < c.width; x++) {
            let dark = false;
            for (let y = 0; y < c.height; y++) dark ||= d[(y * c.width + x) * 4] < 110;
            if (!dark) n++;
          }
          return n;
        }, shot.toString('base64'));
        assert.equal(empty, 0, `a gap in the stroke at ${JSON.stringify(clip)}`);
      }
    });

    test('a headline fills its column on every line', async () => {
      const w = await page.evaluate(() => ['h', 'h2'].map((id) => [...document.querySelectorAll(`#${id} .kashida-line`)].map((l) => { const r = document.createRange(); r.selectNodeContents(l); const b = r.getBoundingClientRect(); return b.width; })));
      for (const lines of w) {
        assert.equal(lines.length, 2);
        for (const x of lines) assert.ok(Math.abs(x - 420) < 3, String(x));
      }
    });

    test('what is copied is the plain text', async () => {
      await page.evaluate(() => { globalThis.got = []; addEventListener('copy', (e) => globalThis.got.push([e.clipboardData.getData('text/plain'), e.clipboardData.getData('text/html')])); });
      const ids = ['h', 'h2', 'p', 'q'];
      for (const id of ids) {
        await page.evaluate((i) => getSelection().selectAllChildren(document.getElementById(i)), id);
        await page.keyboard.press('ControlOrMeta+c');
      }
      const got = await page.evaluate(() => globalThis.got);
      const want = await page.evaluate((all) => { const d = document.createElement('div'); d.innerHTML = globalThis.before.replace(/<br>/g, ' '); return all.map((id) => d.querySelector(`#${id}`).textContent.replace(/\s+/g, ' ').trim()); }, ids);
      assert.deepEqual(got.map(([t]) => t.replace(/\s+/g, ' ').trim()), want);
      for (const [, html] of got) assert.doesNotMatch(html, /kashida|\u200d|\u0640/);
    });

    test('a screen reader gets whole words, once', async () => {
      const tree = await page.locator('body').ariaSnapshot();
      assert.match(tree, /heading "ضوّك مبيّن من هون"/);
      assert.equal(tree.split('الخطّاط بيعبّي السطر للآخر بدون ما يقصّ كلمة').length, 2);
      assert.doesNotMatch(tree, /\u0640/);
    });

    test('a new width sets it again, and undo leaves nothing behind', async () => {
      await page.evaluate(() => { document.body.style.width = '300px'; });
      await page.waitForTimeout(300);
      const w = await page.evaluate(() => document.querySelector('#h .kashida-line').getBoundingClientRect().width);
      assert.ok(Math.abs(w - 300) < 3, String(w));
      const same = await page.evaluate(() => { document.body.style.width = ''; for (const s of globalThis.set) s.undo(); for (const e of document.querySelectorAll('[style=""]')) e.removeAttribute('style'); return document.body.innerHTML === globalThis.before; });
      assert.ok(same);
    });
  });
}
