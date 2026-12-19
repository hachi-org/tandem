// "Have you done this?" cards at iPhone size (390×844, dark): readable blocks, no cut-off text, one language,
// no "Recommended" on Done, board label and code on every card, phone/Mac chip, last card clear of the New task bar.
// Fixture: the two real cards from the user's 19 Dec screenshot (test/fixture/done-cards.json).
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
const two = JSON.parse(fs.readFileSync(new URL('../fixture/done-cards.json', import.meta.url)));
Object.assign(all.tasks, two);
all.tasks['t-1796569948864w'] = { title: '[Agents] Project: Hachi workers', board: 'hachi', kind: 'project', code: 'AGN1', status: 'doing', owner: 'ai', pri: 2 };
all.tasks['t-1797154731042c'] = { title: '[Drone] Project: fly the drone legally', board: 'personal', kind: 'project', code: 'DRN1', status: 'doing', owner: 'ai', pri: 2 };
const SHOTS = new URL('../../shots/', import.meta.url).pathname; fs.mkdirSync(SHOTS, { recursive: true });
const tag = process.env.SHOT_TAG || 'after';
const card = (p, id) => p.locator(`#asks .ask[data-tid="${id}"]`);
export default {
  title: 'Done cards readable on the iPhone',
  open: { board: 'hachi', main: all },
  steps: [
    ['Screenshots at iPhone size, dark', async p => {
      await p.emulateMedia({ colorScheme: 'dark' }); await p.locator('[data-vw=projects]').first().click(); await p.waitForTimeout(500);   // the user's screenshot is the Projects view
      await p.screenshot({ path: SHOTS + `done-${tag}-top.png` });
      await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(400);
      await p.screenshot({ path: SHOTS + `done-${tag}-bottom.png` });
      await card(p, 't-1796579865769l').screenshot({ path: SHOTS + `done-${tag}-hachi.png` });
      await card(p, 't-1797154751299o').screenshot({ path: SHOTS + `done-${tag}-dips.png` });
    }],
    ['Labelled blocks: bold To do with numbered steps, then Why', async p => {
      const c = card(p, 't-1796579865769l');
      expect(await c.locator('.lbl b', { hasText: 'やること' }).count() === 1, 'no bold やること label');
      const n = await c.locator('ol.steps li').count();
      expect(n >= 3 && n <= 4, 'steps (3-4): ' + n);
      expect(await c.locator('.lbl b', { hasText: 'できない理由' }).count() === 1, 'no bold why label');
      expect(await c.locator('ol.steps code', { hasText: 'setup-mac.sh' }).count() >= 1, 'command not in monospace');
    }],
    ['Nothing cut off; undo and detail behind a 詳しく / Details tap', async p => {
      const c = card(p, 't-1796579865769l');
      expect(!/…/.test(await c.innerText()), 'ellipsis');
      expect(!(await c.locator('code', { hasText: '--uninstall' }).isVisible()), 'undo shown before the tap');
      await c.locator('details.dmore summary', { hasText: '詳しく' }).click();
      expect(await c.locator('code', { hasText: '--uninstall' }).isVisible(), 'undo not behind 詳しく');
      await c.screenshot({ path: SHOTS + `done-${tag}-hachi-open.png` });
      expect(await card(p, 't-1797154751299o').locator('details.dmore summary', { hasText: 'Details' }).count() === 1, 'no Details on the Personal card');
    }],
    ['One language per card, no Recommended on Done', async p => {
      const h = await card(p, 't-1796579865769l').locator('.opts').innerText();
      expect(!/Done|Not yet|Recommended|おすすめ/.test(h), 'hachi options: ' + h);
      const d = await card(p, 't-1797154751299o').innerText();
      expect(!/[\u3040-\u30ff]/.test(d), 'Japanese on the Personal card: ' + d);
      expect(!/Recommended/.test(d), 'Recommended on Done');
    }],
    ['Board label and code on both cards, phone/Mac chip', async p => {
      const h = await card(p, 't-1796579865769l').innerText(), d = await card(p, 't-1797154751299o').innerText();
      expect(/Hachi/.test(h) && /AGN1/.test(h), 'hachi label: ' + h.slice(0, 80));
      expect(/(Personal|プライベート)/.test(d) && /DRN1/.test(d), 'personal label: ' + d.slice(0, 80));
      expect(/Macで/.test(h), 'mac chip');
      expect(/On your phone/.test(d) && /NFC/.test(d), 'phone chip / NFC note');
    }],
    ['New task sits above the board tabs and covers nothing', async p => {
      const bar = await p.locator('#add').boundingBox(), seg = await p.locator('#seg').boundingBox();
      expect(bar.y + bar.height <= seg.y, `bar ${bar.y}-${bar.y + bar.height}, tabs at ${seg.y}`);
      expect(await p.locator('#add').evaluate(e => getComputedStyle(e).position) !== 'fixed', 'bar still fixed');
      await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(300);
      const last = await p.locator('#asks .ask').last().boundingBox();
      expect(last.y + last.height <= 844, 'last card off screen at the bottom');
    }],
  ],
};
