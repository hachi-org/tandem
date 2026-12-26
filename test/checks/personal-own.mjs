// Each person has their own Personal board: the teammate's own repo <login>/tasks, never the owner's.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const HACHI = 'hachi-org/tandem-hachi', MINE = 'blau-catsup/tasks';
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
const hachi = { meta: { people: { lucasmasuno: { name: 'Lucas' }, 'blau-catsup': { name: 'Blau' } } },
  tasks: Object.fromEntries(Object.entries(all.tasks).filter(([, t]) => t.board === 'hachi')), notes: {} };
const own = { meta: {}, tasks: { 'b-1': { title: 'Blau personal errand', board: 'personal', status: 'todo', owner: 'ai', pri: 2,
  createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z', requestedBy: 'blau-catsup' } }, notes: {} };
export default {
  title: "Teammate's own Personal board",
  open: { board: 'personal', me: 'blau-catsup', main: true, repos: { [HACHI]: hachi, [MINE]: own } },
  steps: [
    ['Personal shows their own board, nothing of Lucas', async (p, env) => {
      expect(await p.isVisible('#seg button[data-b="personal"]'), 'no Personal tab');
      if (await p.locator('[data-g="todo-queue"]').count()) { await p.click('[data-g="todo-queue"]'); await p.waitForTimeout(300); } 
      expect(await p.isVisible('.row[data-id="b-1"]'), 'own card missing');
      const ids = await p.$$eval('.row', r => r.map(x => x.dataset.id));
      const lucasPersonal = Object.entries(all.tasks).filter(([, t]) => (t.board || 'personal') === 'personal').map(([k]) => k);
      expect(!ids.some(i => lucasPersonal.includes(i)), 'Lucas personal card shown: ' + ids.join(','));
      expect(!env.reqs.some(r => r.repo === 'lucasmasuno/tasks'), 'read Lucas personal repo');
    }],
    ['A personal request saves to their own repo; a Hachi one to Hachi', async (p, env) => {
      await p.fill('#addin', 'Blau new personal'); await p.click('#add button[type=submit]'); await p.waitForTimeout(900);
      expect(Object.values(env.board(MINE).tasks).some(t => t.title === 'Blau new personal'), 'not in own repo; PUTs ' + env.puts);
      await p.click('#seg [data-b="hachi"]');
      await p.fill('#addin', 'Blau hachi request'); await p.click('#add button[type=submit]'); await p.waitForTimeout(900);
      const h = Object.values(env.board(HACHI).tasks).find(t => t.title === 'Blau hachi request');
      expect(h && h.requestedBy === 'blau-catsup', 'not in Hachi repo; PUTs ' + env.puts);
      expect(!Object.values(env.board(MINE).tasks).some(t => t.title === 'Blau hachi request'), 'Hachi card leaked to personal');
    }],
  ],
};
