// A teammate who can read only the Hachi repo (main answers 404): only the Hachi tab, names from Hachi meta, no error.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const hold = async (p, sel) => { const b = await p.locator(sel).boundingBox(); await p.mouse.move(b.x + 20, b.y + 20); await p.mouse.down(); await p.waitForTimeout(650); await p.mouse.up(); await p.waitForTimeout(200); };
const HACHI = 'hachi-org/tandem-hachi';
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
const hachi = { meta: { people: { lucasmasuno: { name: 'Lucas' }, 'blau-catsup': { name: 'Blau', areas: ['design'] } } },
  tasks: Object.fromEntries(Object.entries(all.tasks).filter(([, t]) => t.board === 'hachi')), notes: {} };
const markDone = async (p, id) => { await p.click(`.row[data-id="${id}"]`); await p.click('#sStatus [data-v=done]'); await p.click('#sClose'); };
export default {
  title: 'Teammate: Hachi repo only',
  open: { board: 'personal', me: 'blau-catsup', main: false, repos: { [HACHI]: hachi } },
  steps: [
    ['Only the Hachi tab, Hachi cards showing', async p => {
      if (await p.locator('[data-g="todo-queue"]').count()) { await p.click('[data-g="todo-queue"]'); await p.waitForTimeout(300); }   // the More fold, when there is one
      expect(!(await p.isVisible('#seg button[data-b="personal"]')), 'Personal tab shows');
      expect(await p.$eval('#seg button[data-b="hachi"]', b => b.classList.contains('on')), 'Hachi tab not selected');
      expect(await p.isVisible('.row[data-id="t-todo1"]'), 'Hachi task missing');
      expect(/Synced/.test(await p.innerText('#sync')), 'sync line: ' + await p.innerText('#sync'));
    }],
    ['Owner name comes from Hachi meta', async p => {
      expect(/Lucas/.test(await p.innerText('body')), 'owner name not shown from Hachi meta');
    }],
    ["Lucas's cards are greyed out and locked for the teammate", async p => {
      expect(await p.$eval('.row[data-id="t-todo1"]', r => r.classList.contains('other')), 'not greyed');
      await p.click('.row[data-id="t-todo1"]');
      expect(/Lucas's card/.test(await p.innerText('#sLock')), 'no lock bar');
      expect(await p.$eval('#sTitle', e => e.readOnly), 'title editable');
      await p.click('#sStatus [data-v=done]', { force: true }); await p.waitForTimeout(300);
      expect(!(await p.$eval('#sStatus [data-v=done]', e => e.classList.contains('on'))), 'locked card changed');
      await p.click('#sClose');
    }],
    ['Holding the card makes it actionable; the edit saves to the Hachi repo', async (p, env) => {
      await hold(p, '.row[data-id="t-todo1"]');
      expect(!(await p.$eval('.row[data-id="t-todo1"]', r => r.classList.contains('other'))), 'still greyed after holding');
      expect(!(await p.isVisible('#back.show')), 'the hold also opened the card');
      await p.click('.row[data-id="t-todo1"]');
      await p.click('#sStatus [data-v=done]'); await p.click('#sClose'); await p.waitForTimeout(800);
      expect(env.puts.length === 1 && env.puts[0] === HACHI, 'PUTs: ' + env.puts.join(', '));
    }],
  ],
};
