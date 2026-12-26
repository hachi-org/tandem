// Board by next step: Your turn (your tasks and questions), Working now, Up next (the first 5 an assistant can start).
// The rest folds into More: ready, then waiting on a step or an assistant, then Someday. Project cards stay in Projects.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const ago = d => new Date(Date.now() - d * 864e5).toISOString();
export const board = ({ mine = true } = {}) => {
  const b = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
  const t = (id, title, x) => { b.tasks[id] = { title, board: 'personal', status: 'todo', owner: 'ai', pri: 2, createdAt: ago(5), updatedAt: ago(2), ...x }; };
  b.tasks = {};
  t('p-tnu', 'Project: Tandem UX', { kind: 'project', code: 'TNU1' });
  if (mine) {
    t('m-1', 'Pack spare batteries for drone', { owner: 'me' });
    t('a-now', 'Short code for every project', { status: 'doing', owner: 'claude', project: 'p-tnu', milestone: 'M1' });
  }
  t('q-1', 'Queued: write the spec', { updatedAt: ago(1) });
  t('q-2', 'Queued: review the doc', { owner: 'gemini', pri: 1 });
  t('q-3', 'Queued: low one', { pri: 3 });
  t('q-4', 'Queued: fourth', { pri: 3, updatedAt: ago(3) }); t('q-5', 'Queued: fifth', { pri: 3, updatedAt: ago(4) }); t('q-6', 'Queued: sixth', { pri: 3, updatedAt: ago(5) });
  t('w-1', 'Waits on an assistant', { status: 'waiting', owner: 'claude', needs: ['s-1'] });
  t('s-1', 'Someday: a nice idea', { status: 'someday', pri: 3 });
  return b;
};
const sec = (p, k) => p.innerText(`#groups .group:has([data-g="${k}"])`);
const titles = (p, k = 'todo') => p.$$eval(`#groups .group:has([data-g="${k}"]) .row .ti`, l => l.map(x => x.textContent));
const same = (a, b, m) => expect(JSON.stringify(a) === JSON.stringify(b), m + ': ' + a.join(' | '));
const first5 = ['Queued: review the doc', 'Queued: write the spec', 'Queued: low one', 'Queued: fourth', 'Queued: fifth'];
export default {
  title: 'Board by next step: yours, working, up next, the rest in More',
  open: { board: 'personal', main: board() },
  fullPage: true,
  steps: [
    ['Each task sits in one section; a card waiting on an assistant is not your turn', async p => {
      same(await titles(p, 'waiting'), ['Pack spare batteries for drone'], 'Your turn');
      same(await titles(p, 'doing'), ['TNU1 Short code for every project'], 'Working now');
      same(await titles(p), first5, 'Up next');
      expect(/More · 1 ready · 1 waiting · 1 Someday/.test(await sec(p, 'todo')), 'fold row: ' + await sec(p, 'todo'));
      expect(!/Project: Tandem UX/.test(await p.innerText('#groups')), 'Project card on the Board');
      expect(await p.getAttribute('[data-g="todo-queue"]', 'aria-expanded') === 'false', 'More starts open');
    }],
    ['Tap More: ready, waiting, Someday; a row opens the sheet', async p => {
      await p.click('[data-g="todo-queue"]'); await p.waitForTimeout(300);
      same((await titles(p)).slice(5), ['Queued: sixth', 'Waits on an assistant', 'Someday: a nice idea'], 'folded rows');
      await p.click('.row[data-id="q-1"]'); await p.waitForTimeout(400);
      expect(await p.locator('#sheet').isVisible() && await p.evaluate(() => [...document.querySelectorAll('#sheet input, #sheet textarea')].some(e => /write the spec/.test(e.value)) || /write the spec/.test(document.querySelector('#sheet').innerText)), 'sheet did not open on the queued task');
    }],
    ['New task lands at the top of Up next, above the fold', async p => {
      await p.keyboard.press('Escape'); await p.goto(p.url()); await p.waitForFunction(() => /Synced/.test(document.querySelector('#sync')?.textContent || ''));
      await p.locator('#addin').fill('Call the bike shop');
      await p.locator('#add button[type=submit]').click(); await p.waitForTimeout(800);
      expect((await titles(p))[0] === 'Call the bike shop', 'new task not on top: ' + (await titles(p)).join(' | '));
      await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(200);
      const q = await p.locator('[data-g="todo-queue"]').boundingBox(), bar = await p.locator('#add').boundingBox();
      expect(q && bar && q.y + q.height <= bar.y, 'New task bar covers the queue row');
    }],
  ],
};
