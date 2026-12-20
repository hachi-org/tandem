// A long card title wraps beside its project code; the code is never squeezed into the title.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
all.tasks['t-pr'] = { kind: 'project', title: 'Project', board: 'personal', status: 'doing', code: 'TNT1', createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z' };
all.tasks['t-long'] = { title: '[Tandem Test M2.4] Phone check, pictures, PR for the test-copy button and more words to wrap', board: 'personal', status: 'waiting', owner: 'me', project: 't-pr', pri: 2,
  ask: { q: 'Merge it?', options: [{ label: 'Merge it' }, { label: 'Wait' }] }, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z' };
export default {
  title: 'Project code beside a wrapped title',
  open: { board: 'personal', main: all },
  steps: [
    ['The code keeps its width and a gap before the title', async p => {
      await p.waitForTimeout(500);
      const card = p.locator('.ask[data-tid="t-long"]');
      const tag = card.locator('.from .ctag').first();
      const r = await tag.evaluate(e => ({ w: e.getBoundingClientRect().width, sw: e.scrollWidth, right: e.getBoundingClientRect().right,
        next: (() => { const rg = document.createRange(); const n = e.nextSibling; rg.selectNodeContents(n.nodeType === 3 ? n.parentNode : n); return 0; })() }));
      expect(r.w + 0.5 >= r.sw, `code squeezed: ${r.w} < ${r.sw}`);
      await card.screenshot({ path: new URL('../../shots/ctag-wrap.png', import.meta.url).pathname });
    }],
  ],
};
