// A Dash link with ?board=hachi opens the Hachi board even when the last board was Personal, and the link is cleaned up.
const expect = (c, msg) => { if (!c) throw new Error(msg); };
export default {
  title: 'Board from the link: ?board=hachi',
  open: { board: 'personal', query: '?board=hachi' },
  steps: [
    ['Opens on the Hachi board', async p => {
      const b = await p.evaluate(() => localStorage.getItem('tasks.board'));
      expect(b === 'hachi', 'saved board: ' + b);
      expect(!/board=/.test(await p.evaluate(() => location.search)), 'query left in the URL');
      expect(await p.locator('#groups .row').count() > 0, 'no cards on screen');
    }],
    ['A reload keeps Hachi and nothing breaks', async p => {
      await p.reload(); await p.waitForFunction(() => /Synced|同期済み/.test(document.querySelector('#sync')?.textContent || ''));
      expect(await p.evaluate(() => localStorage.getItem('tasks.board')) === 'hachi', 'board changed after reload');
    }],
  ],
};
