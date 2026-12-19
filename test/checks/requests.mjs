// A card you add is a request for your own assistant: owner Assistant, requestedBy = who added it, saved to the tab's own board.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const HACHI = 'hachi-org/tandem-hachi';
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
const hachi = { meta: { people: { lucasmasuno: { name: 'Lucas' }, 'blau-catsup': { name: 'Blau', areas: ['architecture'] } } },
  tasks: Object.fromEntries(Object.entries(all.tasks).filter(([, t]) => t.board === 'hachi')), notes: {} };
const add = async (p, title) => { await p.fill('#addin', title); await p.click('#add button[type=submit]'); await p.waitForTimeout(900); };
const find = (b, title) => b && Object.values(b.tasks).find(t => t.title === title);
export default {
  title: 'Requests go to the requester\'s assistant',
  open: { board: 'hachi', me: 'blau-catsup', main: false, repos: { [HACHI]: hachi } },
  steps: [
    ['A teammate request on Hachi: Assistant, tagged with their login, saved to Hachi', async (p, env) => {
      await add(p, 'Teammate request');
      const t = find(env.board(HACHI), 'Teammate request');
      expect(t, 'not saved to the Hachi repo; PUTs: ' + env.puts.join(', '));
      expect(t.owner === 'ai' && t.requestedBy === 'blau-catsup' && t.board === 'hachi', JSON.stringify(t));
    }],
  ],
};
