// A teammate with one assistant sees no assistant chip on the New task composer.
import fs from 'node:fs';
const HACHI = 'hachi-org/tandem-hachi';
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
const hachi = { meta: { people: { lucasmasuno: { name: 'Lucas' }, 'blau-catsup': { name: 'Blau' } }, capacityBy: {
  'blau-catsup': { at: 2, codex: { left: 50 } }, lucasmasuno: { at: 1, claude: { left: 60 }, gemini: { left: 90 } } } },
  tasks: Object.fromEntries(Object.entries(all.tasks).filter(([, t]) => t.board === 'hachi')), notes: {} };
export default {
  title: 'Composer for a teammate with one assistant',
  open: { board: 'hachi', me: 'blau-catsup', main: false, repos: { [HACHI]: hachi } },
  steps: [
    ['No chip, the rest is there', async p => {
      await p.waitForTimeout(500);
      if (!(await p.locator('#whoL').isHidden())) throw new Error('chip shown for one assistant');
      await p.locator('#addin').click(); await p.waitForTimeout(200);   // send shows once the bar is open
      if (!(await p.locator('#add button[type=submit]').isVisible())) throw new Error('no send button');
    }],
  ],
};
