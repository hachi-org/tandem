// GIT1 changes page (changes.html, look A): newest first, grouped by day, filter chips, read-only, sample data only.
const expect = (c, msg) => { if (!c) throw new Error(msg); };
export default {
  title: 'Changes page: timeline with thin branches',
  open: { file: 'changes.html', ready: '.row' },
  fullPage: true,
  steps: [
    ['Lists merged PRs newest first, by day', async (p, env) => {
      const rows = await p.locator('.row').count();
      expect(rows === 8, 'rows: ' + rows);
      expect((await p.locator('.dh').count()) >= 2, 'day headers missing');
      expect(env.reqs.every(r => r.repo === 'hachi-org/tandem-hachi' && r.path === 'data/changes.json' && r.method === 'GET'), 'reads: ' + JSON.stringify(env.reqs));
      const w = await p.evaluate(() => document.documentElement.scrollWidth);
      expect(w <= 390, 'wider than the phone: ' + w);
    }],
    ['A project chip shows only that project', async p => {
      await p.click('.chip[data-k="SMP1"]');
      expect((await p.locator('.row').count()) === 2, 'SMP1 rows');
      expect(await p.locator('.chip.on').textContent() === 'SMP1', 'chip not on');
    }],
    ['A who chip shows only that assistant', async p => {
      await p.click('.chip[data-k="who:gemini"]');
      expect((await p.locator('.row').count()) === 3, 'G rows');
      await p.click('.chip[data-k=""]');
      expect((await p.locator('.row').count()) === 8, 'back to all');
    }],
  ],
};
