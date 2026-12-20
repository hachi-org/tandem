// To do shows your own tasks and what an assistant is on now (decision D1, Tandem UX M4.1). Project cards stay in
// Projects; queued assistant work and Someday fold into one Assistant queue row that opens in one tap.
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
  t('s-1', 'Someday: a nice idea', { status: 'someday', pri: 3 });
  return b;
};
const todo = p => p.innerText('#groups .group:has([data-g="todo"])');
const titles = p => p.$$eval('#groups .group:has([data-g="todo"]) .row .ti', l => l.map(x => x.textContent));
export default {
  title: 'To do: mine and active only, the rest in one Assistant queue row',
  open: { board: 'personal', main: board() },
  fullPage: true,
  steps: [
    ['Default: your task and the active one; the queue folds', async p => {
      const g = await todo(p);
      expect(/To do\s*2/.test(g), 'count: ' + g.slice(0, 30));
      expect(JSON.stringify(await titles(p)) === JSON.stringify(['Pack spare batteries for drone', 'TNU1 Short code for every project']), 'rows: ' + (await titles(p)).join(' | '));
      expect(!/Project: Tandem UX/.test(g), 'Project card in To do');
      const now = await p.innerText('.row[data-id="a-now"]');
      expect(/^TNU1/.test(now) && /Working now/.test(await p.innerText('.row[data-id="a-now"] .chips')), 'active row: ' + now);
      expect(await p.locator('.row[data-id="a-now"] .chip.now').count() === 1, 'no dark Working now chip');
      expect(/Assistant queue · 3 queued · 1 Someday/.test(g), 'fold row: ' + g);
      expect(await p.getAttribute('[data-g="todo-queue"]', 'aria-expanded') === 'false', 'queue starts open');
    }],
    ['Tap Assistant queue: queued then Someday; a row opens the sheet', async p => {
      await p.click('[data-g="todo-queue"]'); await p.waitForTimeout(300);
      const t = await titles(p);
      expect(JSON.stringify(t.slice(2)) === JSON.stringify(['Queued: review the doc', 'Queued: write the spec', 'Queued: low one', 'Someday: a nice idea']), 'folded rows: ' + t.join(' | '));
      await p.click('.row[data-id="q-1"]'); await p.waitForTimeout(400);
      expect(await p.locator('#sheet').isVisible() && await p.evaluate(() => [...document.querySelectorAll('#sheet input, #sheet textarea')].some(e => /write the spec/.test(e.value)) || /write the spec/.test(document.querySelector('#sheet').innerText)), 'sheet did not open on the queued task');
    }],
    ['New task lands at the top of To do, above the fold', async p => {
      await p.keyboard.press('Escape'); await p.goto(p.url()); await p.waitForFunction(() => /Synced/.test(document.querySelector('#sync')?.textContent || ''));
      await p.locator('#addin').fill('Call the bike shop');
      await p.locator('#add button[type=submit]').click(); await p.waitForTimeout(800);
      const g = await todo(p);
      expect(/To do\s*3/.test(g), 'count after add: ' + g.slice(0, 30));
      expect((await titles(p))[0] === 'Call the bike shop', 'new task not on top: ' + (await titles(p)).join(' | '));
      await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(200);
      const q = await p.locator('[data-g="todo-queue"]').boundingBox(), bar = await p.locator('#add').boundingBox();
      expect(q && bar && q.y + q.height <= bar.y, 'New task bar covers the queue row');
    }],
  ],
};
