// Project cards count as done items too; a closed project keeps its milestones.
// Closed work folds away: projects done more than 7 days ago sit under one Closed row in Projects; done tasks older
// than 7 days sit under one Older row in Done. Dates are relative to today, so the check never goes stale.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const ago = d => new Date(Date.now() - d * 864e5).toISOString();
const board = () => {
  const b = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
  const proj = (id, title, d) => { b.tasks[id] = { title: 'Project: ' + title, kind: 'project', board: 'hachi', status: 'done', owner: 'ai', pri: 2, doneAt: ago(d), createdAt: ago(30), updatedAt: ago(d) }; };
  proj('p-recent', 'Recently closed', 3); proj('p-old1', 'Closed ten days ago', 10); proj('p-old2', 'Closed long ago', 22);
  const done = (id, title, d, noDoneAt) => { b.tasks[id] = { title, board: 'hachi', status: 'done', owner: 'ai', pri: 2, createdAt: ago(30), updatedAt: ago(d), ...(noDoneAt ? {} : { doneAt: ago(d) }) }; };
  delete b.tasks['t-done'];
  done('d-1', 'Done yesterday', 1); done('d-3', 'Done three days ago', 3); done('d-10', 'Done ten days ago', 10); done('d-15', 'Done without a date', 15, true);
  b.tasks['k-1'] = { title: 'A finished step', board: 'hachi', status: 'done', owner: 'ai', project: 'p-old1', milestone: 'M1', doneAt: ago(10), createdAt: ago(30), updatedAt: ago(10) };
  return b;
};
const texts = (p, sel) => p.$$eval(sel, l => l.map(x => x.innerText));
export default {
  title: 'Closed projects and old done tasks fold away',
  open: { board: 'hachi', main: board() },
  fullPage: true,
  steps: [
    ['Done shows the last 7 days and one Older row', async p => {
      await p.click('[data-g="done"]'); await p.waitForTimeout(300);
      const g = await p.innerText('#groups .group:has([data-g="done"])');
      expect(/Done\s*3/.test(g), 'Done count: ' + g.slice(0, 40));
      expect(/Done yesterday[\s\S]*Done three days ago/.test(g) && /Recently closed/.test(g) && !/ten days ago/.test(g), 'recent rows: ' + g);
      expect(/Older · 5/.test(g), 'no Older · 5 row');
    }],
    ['Older opens, newest first, also without a done date', async p => {
      await p.click('[data-g="closed-done"]'); await p.waitForTimeout(300);
      const g = await p.innerText('#groups .group:has([data-g="done"])');
      expect(/Done ten days ago[\s\S]*Done without a date/.test(g), 'older rows: ' + g);
    }],
    ['Projects: recent closed shows, older ones fold into Closed · 2', async p => {
      await p.click('#view [data-vw=projects]'); await p.waitForTimeout(300);
      const t = await texts(p, '.proj .pt');
      expect(t.some(x => /Recently closed/.test(x)) && !t.some(x => /ten days|long ago/.test(x)), 'projects: ' + t.join(' | '));
      expect(/Closed · 2/.test(await p.innerText('#projects')), 'no Closed · 2 row');
      expect(/closed 3 days ago|closed \w+ \d+/i.test(await p.innerText('#projects')), 'no closed date');
    }],
    ['Closed opens, newest first; a closed project still opens', async p => {
      await p.click('[data-g="closed-proj"]'); await p.waitForTimeout(300);
      const t = await texts(p, '.proj .pt');
      const i = t.findIndex(x => /ten days/.test(x)), j = t.findIndex(x => /long ago/.test(x));
      expect(i > -1 && j > i, 'order: ' + t.join(' | '));
      await p.click('[data-pg="p-old1"]'); await p.waitForTimeout(200);
      expect((await p.getAttribute('[data-pg="p-old1"]', 'aria-expanded')) === 'true' && /M1 · done/.test(await p.innerText('#projects')), 'closed project did not open');
      await p.click('[data-pg="p-old1"]'); await p.waitForTimeout(200);
      expect((await p.getAttribute('[data-pg="p-old1"]', 'aria-expanded')) === 'false', 'project did not close again');
    }],
  ],
};
