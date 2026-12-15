// The teammate sees their own figure first (from the Hachi repo), then the owner's; no "your assistant" wording.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const HACHI = 'hachi-org/tandem-hachi';
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
const later = new Date(Date.now() + 3 * 3600e3).toISOString();
const hachi = { meta: { people: { lucasmasuno: { name: 'Lucas' }, 'blau-catsup': { name: 'Blau' } }, capacityBy: {
  'blau-catsup': { at: 2, codex: { left: 50, reset: later, weekLeft: 70 } },
  lucasmasuno: { at: 1, claude: { left: 60, reset: later }, gemini: { left: 90, reset: later } } } },
  tasks: Object.fromEntries(Object.entries(all.tasks).filter(([, t]) => t.board === 'hachi')), notes: {} };
export default {
  title: 'Usage per person (teammate)',
  open: { board: 'hachi', me: 'blau-catsup', main: false, repos: { [HACHI]: hachi } },
  steps: [
    ['Only their own figure, never the owner\'s', async p => {
      await p.click('#view [data-vw=projects]');
      const t = await p.innerText('#projects .cap');
      expect(/^Room now for about 3 hour-long tasks/.test(t.trim()), 'own first: ' + t);
      expect(!/Lucas|21 hour/.test(t), 'owner figure shown: ' + t);
      await p.click('#projects .cap button[data-cap]');
      const s = await p.innerText('#projects .cap');
      expect(/ChatGPT · 50% left/.test(s) && !/Gemini · |Claude · /.test(s), 'teammate split: ' + s);
    }],
  ],
};
