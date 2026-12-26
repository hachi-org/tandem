// Projects view: open projects sit in folders (a project card's `folder`, "1 Name": the number orders and stays hidden).
// Folders start closed and remember what was opened; finished projects share one folder; no folders = the plain list.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const ago = d => new Date(Date.now() - d * 864e5).toISOString();
const b = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
for (const [k, t] of Object.entries(b.tasks)) if (t.kind === 'project') delete b.tasks[k];
const proj = (id, title, folder, status = 'todo') => { b.tasks[id] = { title: 'Project: ' + title, kind: 'project', board: 'hachi', status, owner: 'ai', pri: 2, ...(folder ? { folder } : {}), ...(status === 'done' ? { doneAt: ago(id === 'p-old' ? 20 : 1) } : {}), createdAt: ago(30), updatedAt: ago(1) }; };
proj('p-a1', 'とても長い題名の見本（狭い画面で二行以上に折り返すことを確かめるための題名）', '1 読みもの'); proj('p-a2', '写真の整理', '1 読みもの');
proj('p-b', '買い物メモ', '2 アプリ'); proj('p-c', 'Newest thing', '10 道具と開発'); proj('p-x', 'Not filed yet');
proj('p-new', 'Finished yesterday', '2 アプリ', 'done'); proj('p-old', 'Finished long ago', '', 'done');
const kid = (id, project, status) => { b.tasks[id] = { title: 'Step ' + id, board: 'hachi', status, owner: status === 'waiting' ? 'me' : 'ai', project, milestone: 'M1', pri: 2, createdAt: ago(3), updatedAt: ago(1) }; };
kid('k1', 'p-a1', 'waiting'); kid('k2', 'p-a1', 'waiting'); kid('k3', 'p-a2', 'todo'); kid('k4', 'p-b', 'waiting'); b.tasks.k4.owner = 'claude';   // waits on an assistant, not on you
const heads = p => p.$$eval('#projects .pfold', l => l.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
const titles = p => p.$$eval('#projects .proj .pt', l => l.map(x => x.innerText));
export default {
  title: 'Projects in folders',
  open: { board: 'hachi', main: b },
  fullPage: true,
  steps: [
    ['Folders in number order, closed, with counts', async p => {
      await p.click('#view [data-vw=projects]'); await p.waitForTimeout(300);
      const h = await heads(p);
      expect(h.length === 5, 'folders: ' + h.join(' | '));
      expect(/^読みもの 2 projects · 1 waiting on you/.test(h[0]), 'first: ' + h[0]);   // projects that wait, not tasks
      expect(/^アプリ 1 project ›/.test(h[1]) && /^道具と開発/.test(h[2]) && /^Other/.test(h[3]) && /^Finished 2/.test(h[4]), 'order: ' + h.join(' | '));
      expect((await titles(p)).length === 0, 'a project shows while every folder is closed');
      const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); expect(w <= 0, 'page scrolls sideways by ' + w);
      const m = await p.$$eval('#projects .pfold', l => Math.min(...l.map(x => x.getBoundingClientRect().height))); expect(m >= 44, 'tap height ' + m);
    }],
    ['A folder opens to its own projects, each closed', async p => {
      await p.click('[data-fd="hachi:1 読みもの"]'); await p.waitForTimeout(300);
      const t = await titles(p); expect(t.length === 2 && /長い題名の見本/.test(t.join()) && /写真の整理/.test(t.join()), 'projects: ' + t.join(' | '));
      expect((await p.locator('#projects .prow').count()) === 0, 'tasks show before the project is opened');
    }],
    ['A project inside still opens to its tasks', async p => {
      await p.click('[data-pg="p-a1"]'); await p.waitForTimeout(300);
      expect((await p.locator('#projects .prow').count()) === 2, 'tasks missing');
      await p.click('[data-pg="p-a1"]'); await p.waitForTimeout(200);
    }],
    ['Finished holds recent and old closed projects, newest first', async p => {
      await p.click('[data-fd="hachi::done"]'); await p.waitForTimeout(300);
      expect(/yesterday[\s\S]*long ago/.test((await titles(p)).join()), 'finished: ' + (await titles(p)).join(' | '));
    }],
    ['Open folders are remembered after a reload', async p => {
      await p.reload(); await p.waitForTimeout(1200);
      expect((await p.getAttribute('[data-fd="hachi:1 読みもの"]', 'aria-expanded')) === 'true', 'folder closed after reload');
      expect((await p.getAttribute('[data-fd="hachi:2 アプリ"]', 'aria-expanded')) === 'false', 'another folder opened by itself');
    }],
  ],
};
