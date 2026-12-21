// A project header starts at the left with its code, whatever the title's length; only the fold arrow sits right.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
const at = '2026-12-01T00:00:00Z';
all.tasks['p-short'] = { kind: 'project', title: '[Board] Project: Less on the user', board: 'personal', status: 'doing', code: 'BRD1', createdAt: at, updatedAt: at };
all.tasks['p-long'] = { kind: 'project', title: '[Drone] Project: Fly your new drone legally in Japan', board: 'personal', status: 'doing', code: 'DRN1', slug: 'drone-japan', createdAt: at, updatedAt: at };
for (const [id, p] of [['s1', 'p-short'], ['s2', 'p-long']]) all.tasks[id] = { title: 'Step', board: 'personal', status: 'todo', owner: 'ai', project: p, milestone: 'M1', pri: 2, createdAt: at, updatedAt: at };
export default {
  title: 'Project header alignment',
  open: { board: 'personal', main: all },
  steps: [
    ['Short and long titles both start at the left; the arrow is on the right', async p => {
      await p.click('#view [data-vw=projects]'); await p.waitForTimeout(400);
      for (const id of ['p-short', 'p-long']) {
        const ph = p.locator(`.ph[data-pg="${id}"]`), box = await ph.boundingBox(), tag = await ph.locator('.ctag').boundingBox(), ch = await ph.locator('.pt > span:last-child').boundingBox();
        expect(tag.x - box.x < 24, `${id}: code starts ${Math.round(tag.x - box.x)}px in`);
        expect(ch.x > tag.x + 100, `${id}: arrow not on the right`);
      }
      await p.emulateMedia({ colorScheme: 'dark' }); await p.locator('.ph[data-pg="p-short"]').evaluate(e => window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 120)); await p.waitForTimeout(300);
      await p.screenshot({ path: new URL('../../shots/proj-head-short.png', import.meta.url).pathname });
    }],
  ],
};
