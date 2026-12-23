// A board file over 1 MB: GitHub's JSON answer leaves the content out, so the app reads it raw (12/23: the Hachi
// board passed 1 MB and the phone showed "Can't reach GitHub"). Also: a save on the big board still goes through.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const main = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixture', 'board.json'), 'utf8'));
const big = structuredClone(main); big.notes = big.notes || {};
for (let i = 0; i < 1400; i++) big.notes['n-pad-' + i] = { text: 'old answered note '.repeat(50), board: 'personal', by: 'me', state: 'done', createdAt: '2026-01-01T00:00:00Z' };
export default {
  title: 'Board file over 1 MB still loads and saves',
  open: { board: 'personal', main: big },
  steps: [
    ['The board loads and says synced', async p => {
      await p.waitForTimeout(800);
      const sync = await p.$eval('#sync', e => e.textContent);
      expect(/Synced with GitHub/.test(sync), 'sync line: ' + sync);
      expect(await p.locator('#groups .row').count() > 0, 'no cards shown');
    }],
    ['A new task saves', async (p, env) => {
      await p.locator('#addin').click(); await p.locator('#addin').fill('Large board save check');
      await p.locator('#add button[type=submit]').click(); await p.waitForTimeout(1500);
      expect(env.saves.length === 1, 'saves: ' + env.saves.length);
      expect(!/Not saved/.test(await p.locator('body').innerText()), 'save failed');
    }],
  ],
};
