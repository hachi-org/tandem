// A picture sent on a card goes to the repo of that card's board, not the board open on screen (found 19 Dec).
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const until = async (f, msg, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return; await new Promise(r => setTimeout(r, 100)); } throw new Error(msg); };
const HACHI = 'hachi-org/tandem-hachi', MAIN = 'lucasmasuno/tasks';
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
const part = b => Object.fromEntries(Object.entries(all.tasks).filter(([, t]) => (t.board || 'personal') === b));
const main = { meta: { ...all.meta, stores: ['hachi'] }, tasks: part('personal'), notes: {} };
main.tasks['t-qp'] = { title: 'Personal question', board: 'personal', status: 'waiting', owner: 'me', pri: 2, askedBy: 'claude', ask: { q: 'Which photo?', options: [{ label: 'A' }, { label: 'B' }] }, visuals: [{ path: 'visuals/t-qp/pin-shot.png', caption: 'Test: phone', test: true }], createdAt: '2026-12-18T00:00:00Z', updatedAt: '2026-12-18T00:00:00Z' };
const hachi = { meta: {}, tasks: part('hachi'), notes: all.notes };
// 1×1 PNG
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
export default {
  title: 'Pictures go to the card\'s own repo',
  open: { board: 'hachi', main, repos: { [HACHI]: hachi } },
  steps: [
    ['Pin feedback on that card\'s test picture also stays in the Personal repo', async (p, env) => {
      await p.waitForSelector('[data-view="t:t-qp"]'); await p.click('[data-view="t:t-qp"]');
      await until(() => p.evaluate(() => document.querySelector('#lbImg').naturalWidth > 0), 'picture did not load');
      await p.click('#lbFb'); await p.click('#lbMenu [data-fb="pin"]');
      const b = await p.locator('#lbPins').boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
      await p.fill('#lbEdIn', 'Off here'); await p.click('#lbPinGo');
      await until(() => env.uploads.length === 1 && Object.values(env.board(MAIN).notes).some(n => n.pinFeedback), 'no pin upload or note');
      expect(env.uploads[0].repo === MAIN, 'pin picture went to ' + env.uploads[0].repo);
      expect(!Object.values(env.board(HACHI).notes).some(x => x.pinFeedback), 'pin note written to the Hachi repo');
      await p.click('#lbX'); await p.waitForTimeout(300);
    }],
    ['On the Hachi tab, answer a Personal question with a picture (waits, then Send)', async (p, env) => {
      const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-attach="other:t-qp"]')]);
      await fc.setFiles({ name: 'shot.png', mimeType: 'image/png', buffer: png });
      await until(() => env.uploads.length === 2, 'no upload');
      expect(!Object.values(env.board(MAIN).notes).some(n => n.taskId === 't-qp' && !n.pinFeedback), 'answered before Send');   // the picture waits in the box
      await p.click('[data-othersend="t-qp"]');
      await until(() => Object.values(env.board(MAIN).notes).some(n => n.taskId === 't-qp' && !n.pinFeedback), 'answer not saved after Send');
    }],
    ['The picture and the answer are both in the Personal repo', async (p, env) => {
      expect(env.uploads[1].repo === MAIN, 'picture went to ' + env.uploads[1].repo);
      const n = Object.values(env.board(MAIN).notes).find(x => x.taskId === 't-qp' && !x.pinFeedback);
      expect(n.images && n.images[0] === env.uploads[1].path, JSON.stringify(n));
      expect(!Object.values(env.board(HACHI).notes).some(x => x.taskId === 't-qp'), 'answer written to the Hachi repo');
    }],
  ],
};
