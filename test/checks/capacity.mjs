// Usage per person: the signed-in person sees their own figure (merged); a tap splits it into Claude and Gemini.
// On Hachi the teammate's figure (saved in the Hachi repo) shows below; on Personal only your own.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const HACHI = 'hachi-org/tandem-hachi';
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
const part = b => Object.fromEntries(Object.entries(all.tasks).filter(([, t]) => (t.board || 'personal') === b));
const later = new Date(Date.now() + 3 * 3600e3).toISOString();
const people = { lucasmasuno: { name: 'Lucas' }, 'blau-catsup': { name: 'Blau', areas: ['architecture'] } };
// the owner's old-style figure (meta.capacity) in main; the teammate's in the Hachi repo
const main = { meta: { ...all.meta, people, stores: ['hachi'], capacity: { at: 1, claude: { left: 60, reset: later, weekLeft: 40 }, gemini: { left: 90, reset: later, weekLeft: 80 } } },
  tasks: { ...part('personal'), 'p-mine': { title: 'Project: personal one', kind: 'project', status: 'doing', owner: 'ai', board: 'personal', pri: 2, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z' } }, notes: {} };
const hachi = { meta: { people, capacityBy: { 'blau-catsup': { at: 2, claude: { left: 50, reset: later, weekLeft: 70 } } } }, tasks: part('hachi'), notes: {} };
const cap = p => p.innerText('#projects .cap');
export default {
  title: 'Usage per person',
  open: { board: 'hachi', main, repos: { [HACHI]: hachi } },
  steps: [
    ['Your own figure, merged, plus the teammate\'s on Hachi', async p => {
      await p.click('#view [data-vw=projects]');
      const t = await cap(p);
      // owner: claude (60-20)/10=4 + gemini (90-5)/5=17 = 21; teammate: (50-20)/10=3
      expect(/Room now for about 21 hour-long tasks/.test(t), 'own figure: ' + t);
      expect(/Blau: Room now for about 3 hour-long tasks/.test(t), 'teammate figure: ' + t);
      expect(!/Claude|Gemini|your assistant/i.test(t), 'split or "your assistant" shown before a tap: ' + t);
    }],
    ['A tap splits yours into Claude and Gemini; another tap merges it', async p => {
      await p.click('#projects .cap button[data-cap]');
      const t = await cap(p);
      expect(/Claude · 60% left/.test(t) && /Gemini · 90% left/.test(t), 'split: ' + t);
      expect(/Room now for about 21/.test(t), 'merged line gone: ' + t);
      await p.click('#projects .cap button[data-cap]');
      expect(!/Claude|Gemini/.test(await cap(p)), 'did not merge back');
    }],
    ['On Personal only your own figure', async p => {
      await p.click('#seg [data-b="personal"]'); await p.click('#view [data-vw=projects]').catch(() => {});
      const t = await cap(p).catch(() => '');
      expect(/Room now for about 21/.test(t) && !/Blau/.test(t), 'personal: ' + t);
    }],
  ],
};
