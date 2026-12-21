// A plain https address in a question step is a tappable link, even when the writer put code marks inside it.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
all.tasks['t-url'] = { title: '[Drop M2a] Publish the game', board: 'personal', status: 'waiting', owner: 'me', pri: 2,
  ask: { q: 'Done?', options: [{ label: 'Done' }, { label: 'Not yet' }], steps: [
    { text: 'Check that https:/`/hachi-org.github.io/projects/drop`/ opens on your phone.' },
    { text: 'Run `bash ~/tools/setup.sh` and see https://example.com/a?b=1&c=2.' }] },
  createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z' };
export default {
  title: 'Links in question steps',
  open: { board: 'personal', main: all },
  steps: [
    ['Both addresses are links and the command stays code', async p => {
      await p.waitForTimeout(500);
      const card = p.locator('.ask[data-tid="t-url"]');
      const hrefs = await card.locator('.steps a').evaluateAll(as => as.map(a => a.getAttribute('href')));
      expect(hrefs.includes('https://hachi-org.github.io/projects/drop/'), 'mended link missing: ' + hrefs);
      expect(hrefs.includes('https://example.com/a?b=1&c=2'), 'plain link missing: ' + hrefs);
      expect(await card.locator('.steps code').count() === 1, 'the command should be the only code');
    }],
  ],
};
