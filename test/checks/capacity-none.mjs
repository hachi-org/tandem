// A teammate whose assistant reports no usage sees no usage line at all (not the owner's).
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const HACHI = 'hachi-org/tandem-hachi';
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
const later = new Date(Date.now() + 3 * 3600e3).toISOString();
const hachi = { meta: { people: { lucasmasuno: { name: 'Lucas' }, 'blau-catsup': { name: 'Blau' } },
  capacityBy: { lucasmasuno: { at: 1, claude: { left: 60, reset: later }, gemini: { left: 90, reset: later } } } },
  tasks: Object.fromEntries(Object.entries(all.tasks).filter(([, t]) => t.board === 'hachi')), notes: {} };
export default {
  title: 'No usage line without your own report',
  open: { board: 'hachi', me: 'blau-catsup', main: false, repos: { [HACHI]: hachi } },
  steps: [
    ['No usage line for the teammate', async p => {
      await p.click('#view [data-vw=projects]');
      expect(!(await p.locator('#projects .cap').count()), 'a usage line shows: ' + (await p.locator('#projects .cap').allInnerTexts()).join(' / '));
    }],
  ],
};
