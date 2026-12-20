// fb.js on a live test copy (test/fixture/fb-page.html): round button, quick options, numbered pins, draft, hand-off link.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const PAGE = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixture', 'fb-page.html')).href;
const fb = (p, id) => p.locator('#tandem-fb').locator('#' + id);
const payload = u => JSON.parse(Buffer.from(new URL(u).hash.replace(/^#fb=/, ''), 'base64url').toString('utf8'));
const KEY = 'tandem.fb.file://' + new URL(PAGE).pathname;
export default {
  title: 'Feedback button on a live test copy (fb.js)',
  steps: [
    ['Button shows on a test copy with a card', async p => {
      // Tandem itself stands in as a plain page here: the check reads the link it was opened with
      await p.route('https://lucasmasuno.github.io/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>Tandem</p>' }));
      await p.goto(PAGE); await fb(p, 'fab').waitFor();
      await p.evaluate(() => { const s = document.createElement('script'); s.src = '../../fb.js'; document.body.appendChild(s) });   // no data-task
      await p.waitForTimeout(300);
      expect(await p.locator('#tandem-fb').count() === 1, 'a script without data-task added a button');
    }],
    ['Button sits above the page\'s own bottom bar', async p => {
      await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(200);
      const b = await fb(p, 'fab').boundingBox(), bar = await p.locator('#appbar').boundingBox();
      expect(b.y + b.height <= bar.y, `button ${b.y + b.height} overlaps bar ${bar.y}`);
      await p.evaluate(() => scrollTo(0, 0));
    }],
    ['Tap opens the three options', async p => {
      await fb(p, 'fab').tap();
      const t = await fb(p, 'menu').innerText();
      expect(/Looks good/.test(t) && /Something's off/.test(t) && /Pin feedback/.test(t), 'menu: ' + t);
    }],
    ['Three pins with notes, editing pin 3', async p => {
      await fb(p, 'menu').locator('[data-v=pin]').tap();
      await p.touchscreen.tap(80, 150); await fb(p, 'edIn').fill('Title too big');
      await p.touchscreen.tap(300, 300); await fb(p, 'edIn').fill('Not sure about this one');
      await p.evaluate(() => scrollTo(0, 400)); await p.waitForTimeout(150);
      await p.touchscreen.tap(200, 420); await fb(p, 'edIn').fill('Spacing between rows');
      expect(await fb(p, 'cnt').innerText() === '3 pins', 'count: ' + await fb(p, 'cnt').innerText());
      expect(await fb(p, 'edN').innerText() === '3', 'editing ' + await fb(p, 'edN').innerText());
    }],
    ['Delete pin 2: the rest renumber', async p => {
      await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(150);
      await fb(p, 'lay').locator('[data-i="1"]').tap(); await fb(p, 'edDel').tap();
      expect(await fb(p, 'cnt').innerText() === '2 pins', 'count after delete');
      expect(await fb(p, 'lay').locator('.pin').count() === 2, 'circles after delete');
    }],
    ['Draft survives a reload', async p => {
      await p.reload(); await fb(p, 'fab').waitFor();
      expect((await fb(p, 'fab').innerText()).includes('2'), 'badge: ' + await fb(p, 'fab').innerText());
      const d = JSON.parse(await p.evaluate(k => localStorage.getItem(k), KEY) || '[]');
      expect(d.length === 2 && d[1].text === 'Spacing between rows' && d[1].scrollY === 400, 'draft: ' + JSON.stringify(d));
    }],
    ['Send opens Tandem with the pins in the link', async p => {
      await fb(p, 'fab').tap(); await fb(p, 'menu').locator('[data-v=pin]').tap();
      expect(await fb(p, 'lay').locator('.pin').count() === 2, 'draft not shown in pin mode');
      await Promise.all([p.waitForURL(/lucasmasuno\.github\.io\/tandem\/#fb=/), fb(p, 'go').tap()]);
      const j = payload(p.url());
      expect(j.v === 1 && j.task === 't-demo-fb' && j.verdict === 'pin' && j.vw === 390 && j.vh === 844 && j.ua === 'ios', 'meta: ' + JSON.stringify(j));
      expect(j.pins.length === 2 && j.pins[0].n === 1 && j.pins[1].n === 2 && j.pins[0].text === 'Title too big' && j.pins[1].scrollY === 400, 'pins: ' + JSON.stringify(j.pins));
      expect(j.pins.every(q => q.el && q.el.sel && q.x > 0 && q.x < 100 && q.y > 0 && q.y < 100), 'positions/elements: ' + JSON.stringify(j.pins));
      expect(/Sample item/.test(j.pins[1].el.text), 'element under pin 2: ' + JSON.stringify(j.pins[1].el));
      expect(!j.url.includes('#') && j.url.startsWith('file:'), 'url: ' + j.url);
    }],
    ['Draft is cleared once sent', async p => {
      await p.goto(PAGE); await fb(p, 'fab').waitFor();
      expect(await p.evaluate(k => localStorage.getItem(k), KEY) === null, 'draft still there');
      expect((await fb(p, 'fab').innerText()).trim() === '✎', 'badge still shown');
    }],
    ['Something\'s off: a short note', async p => {
      await fb(p, 'fab').tap(); await fb(p, 'menu').locator('[data-v=off]').tap();
      await fb(p, 'offIn').fill('The list feels slow to scroll');
    }],
    ['Its Send carries the note', async p => {
      await Promise.all([p.waitForURL(/#fb=/), fb(p, 'offGo').tap()]);
      const j = payload(p.url());
      expect(j.verdict === 'off' && j.text === 'The list feels slow to scroll' && j.pins.length === 0, JSON.stringify(j));
    }],
    ['Looks good is one tap', async p => {
      await p.goto(PAGE); await fb(p, 'fab').waitFor(); await fb(p, 'fab').tap();
      await Promise.all([p.waitForURL(/#fb=/), fb(p, 'menu').locator('[data-v=ok]').tap()]);
      expect(payload(p.url()).verdict === 'ok', 'verdict');
    }],
  ],
};
