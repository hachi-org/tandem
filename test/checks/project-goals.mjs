// Projects by goal: a project card's `goal` ("1 Name": the number orders and stays hidden) puts it under a heading, `parent`
// under its main project, `short` names the row. One row each, opened in place; finished ones fold; no goals = the plain list.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const ago = d => new Date(Date.now() - d * 864e5).toISOString();
const b = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
for (const [k, t] of Object.entries(b.tasks)) if (t.kind === 'project') delete b.tasks[k];
const proj = (id, title, x) => { b.tasks[id] = { title: 'Project: ' + title, kind: 'project', board: 'hachi', status: 'todo', owner: 'ai', pri: 2, createdAt: ago(30), updatedAt: ago(1), ...x }; };
proj('p-tool', 'Garden tools', { goal: '10 Tools', code: 'TOL1' });
proj('p-part', 'Shelf for the books, with a very long title that would never fit on one phone row', { goal: '9 Wrong', parent: 'p-main', code: 'SHF1', short: 'Shelf', pri: 1 });
proj('p-main', 'Reading room', { goal: '2 Reading', code: 'REA1' });
proj('p-long', 'Another very long project title without any short name that has to be cut off', { goal: '2 Reading', code: 'LNG1' });
proj('p-x', 'Not sorted yet'); proj('p-loop', 'Its own parent', { goal: '10 Tools', parent: 'p-loop' });
proj('p-new', 'Finished yesterday', { goal: '2 Reading', status: 'done', doneAt: ago(1) }); proj('p-old', 'Finished long ago', { status: 'done', doneAt: ago(20) });
const kid = (id, project, x) => { b.tasks[id] = { title: 'Step ' + id, board: 'hachi', status: 'todo', owner: 'ai', project, milestone: 'M1', pri: 2, createdAt: ago(3), updatedAt: ago(1), ...x }; };
kid('k1', 'p-main', { status: 'waiting', owner: 'me' }); kid('k2', 'p-part', { status: 'doing', owner: 'claude' });
kid('k3', 'p-tool', { status: 'waiting', owner: 'claude' }); kid('k4', 'p-tool'); kid('k5', 'p-tool', { status: 'done', doneAt: ago(1) });
const rows = p => p.$$eval('#projects .goals', l => l.map(g => [g.previousElementSibling.innerText, ...[...g.querySelectorAll('.pr')].map(r => (r.classList.contains('kid') ? '> ' : '') + r.innerText.replace(/\s+/g, ' ').trim())]));
export default {
  title: 'Projects by goal',
  open: { board: 'hachi', main: b },
  fullPage: true,
  steps: [
    ['Goals in number order, parts under their main project, one line each', async p => {
      await p.click('#view [data-vw=projects]'); await p.waitForTimeout(300);
      const g = await rows(p), t = JSON.stringify(g);
      expect(g.map(x => x[0]).join() === 'Reading,Tools,Other', 'goals: ' + t);
      expect(/^REA1 Reading room Your turn$/.test(g[0][1]) && g[0][2] === '> SHF1 Shelf Working now' && /^LNG1/.test(g[0][3]), 'reading: ' + t);
      expect(g[1].includes('TOL1 Garden tools 2 left') && g[1].some(x => /Its own parent/.test(x)), 'tools: ' + t);   // waiting on an assistant is not your turn
      expect(g.flat().length === 9, 'a project is missing or shown twice: ' + t);
      const m = await p.$$eval('#projects .pr', l => l.map(x => x.getBoundingClientRect().height)); expect(Math.min(...m) >= 44 && Math.max(...m) < 60, 'row heights ' + m);
      const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); expect(w <= 0, 'page scrolls sideways by ' + w);
    }],
    ['A project opens in place and closes again', async p => {
      await p.click('[data-pg="p-main"]'); await p.waitForTimeout(300);
      expect(await p.locator('#projects .prow').count() === 1 && (await rows(p))[0].length === 3, 'tasks missing or other rows moved');
      await p.click('[data-pg="p-main"]'); await p.waitForTimeout(300);
      expect(await p.locator('#projects .prow').count() === 0 && (await rows(p))[0].length === 4, 'project did not close');
    }],
    ['A card waiting on an assistant is tagged Waiting, not Your turn', async p => {
      await p.click('[data-pg="p-tool"]'); await p.waitForTimeout(300);
      const t = await p.innerText('.prow[data-pid="k3"]'); expect(/Waiting/.test(t) && !/Your/.test(t), 'tag: ' + t);
      await p.click('[data-pg="p-tool"]'); await p.waitForTimeout(300);
    }],
    ['Finished folds every closed project, newest first', async p => {
      expect(/Finished · 2/.test(await p.innerText('#projects')), 'no Finished · 2');
      await p.click('[data-g="closed-proj"]'); await p.waitForTimeout(300);
      expect(/yesterday[\s\S]*long ago/.test(await p.innerText('#projects')), 'finished order');
    }],
  ],
};
