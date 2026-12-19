// A picture sent on a card goes to the repo of that card's board, not the board open on screen (found 19 Dec).
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const until = async (f, msg, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return; await new Promise(r => setTimeout(r, 100)); } throw new Error(msg); };
const HACHI = 'hachi-org/tandem-hachi', MAIN = 'lucasmasuno/tasks';
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
const part = b => Object.fromEntries(Object.entries(all.tasks).filter(([, t]) => (t.board || 'personal') === b));
const main = { meta: { ...all.meta, stores: ['hachi'] }, tasks: part('personal'), notes: {} };
main.tasks['t-qp'] = { title: 'Personal question', board: 'personal', status: 'waiting', owner: 'me', pri: 2, askedBy: 'claude', ask: { q: 'Which photo?', options: [{ label: 'A' }, { label: 'B' }] }, createdAt: '2026-12-18T00:00:00Z', updatedAt: '2026-12-18T00:00:00Z' };
const hachi = { meta: {}, tasks: part('hachi'), notes: all.notes };
// 1×1 PNG
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
export default {
  title: 'Pictures go to the card\'s own repo',
  open: { board: 'hachi', main, repos: { [HACHI]: hachi } },
  steps: [
    ['On the Hachi tab, answer a Personal question with a picture', async (p, env) => {
      await p.waitForSelector('[data-attach="other:t-qp"]');
      const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-attach="other:t-qp"]')]);
      await fc.setFiles({ name: 'shot.png', mimeType: 'image/png', buffer: png });
      await until(() => env.uploads.length === 1 && Object.values(env.board(MAIN).notes).some(n => n.taskId === 't-qp'), 'no upload or answer saved');
    }],
    ['The picture and the answer are both in the Personal repo', async (p, env) => {
      expect(env.uploads[0].repo === MAIN, 'picture went to ' + env.uploads[0].repo);
      const n = Object.values(env.board(MAIN).notes).find(x => x.taskId === 't-qp');
      expect(n.images && n.images[0] === env.uploads[0].path, JSON.stringify(n));
      expect(!Object.values(env.board(HACHI).notes).some(x => x.taskId === 't-qp'), 'answer written to the Hachi repo');
    }],
  ],
};
