// A teammate with one assistant sees no assistant chip on the New task composer.
import fs from 'node:fs';
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
all.meta = { ...(all.meta || {}), capacityBy: { lucasmasuno: { at: 1, claude: { left: 80 }, gemini: { left: 90 } }, 'blau-catsup': { at: 1, codex: { left: 50 } } } };
export default {
  title: 'Composer for a teammate with one assistant',
  open: { board: 'hachi', me: 'blau-catsup', main: all },
  steps: [
    ['No chip, the rest is there', async p => {
      await p.waitForTimeout(500);
      if (!(await p.locator('#whoL').isHidden())) throw new Error('chip shown for one assistant');
      if (!(await p.locator('#add button[type=submit]').isVisible())) throw new Error('no send button');
    }],
  ],
};
