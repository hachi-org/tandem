// Tap the Assistant card: a full-screen history, newest first, of the assistant's replies and every answer to a
// question (who answered, the option, the question, the project code). Filters by board and person; Close shuts it.
import forYouBoard from '../for-you-board.mjs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const board = () => {
  const b = forYouBoard();
  const n = (id, v) => { b.notes[id] = { state: 'read', to: '', ...v }; };
  n('h-1', { text: 'Quiet hours', taskId: 'q-b', board: 'hachi', by: 'me', who: 'blau-catsup', decision: true, q: 'What should the setting be called?', createdAt: '2026-12-08T10:00:00.000Z' });
  n('h-2', { text: 'Started on the card', taskId: 'q-a', board: 'hachi', by: 'claude', createdAt: '2026-12-08T11:00:00.000Z' });
  n('h-3', { text: 'Compact list', taskId: 'q-a', board: 'hachi', by: 'me', who: 'lucasmasuno', decision: true, q: 'Which layout?', opts: ['Compact list', 'Roomy list', 'Cards'], createdAt: '2026-12-08T12:00:00.000Z' });
  n('h-4', { text: 'Just a note to the assistant', board: 'hachi', by: 'me', who: 'lucasmasuno', state: 'queued', createdAt: '2026-12-08T13:00:00.000Z' });
  n('h-5', { text: 'Weekly', taskId: 't-personal', board: 'personal', by: 'me', who: 'lucasmasuno', decision: true, createdAt: '2026-12-08T09:00:00.000Z' });
  return b;
};
export default {
  title: 'Assistant history',
  open: { board: 'hachi', main: board() },
  steps: [
    ['Tapping the Assistant card opens the history', async p => {
      await p.click('#qhead'); await p.waitForTimeout(300);
      expect(await p.locator('#hist').isVisible(), 'history did not open');
    }],
    ['Newest first: replies and answers, not plain notes; who, option, question, code', async p => {
      const rows = await p.$$eval('#hsList li', l => l.map(x => x.innerText));
      expect(rows.length === 4 && !(await p.evaluate(() => window.__xss)), 'rows: ' + rows.length + ' ' + JSON.stringify(rows));
      expect(/^You/.test(rows[0]) && /Compact list/.test(rows[0]) && /Which layout\?/.test(rows[0]) && /DEM1/.test(rows[0]), 'first row: ' + rows[0]);
      const opts = await p.$$eval('#hsList li:first-child .ho > *', o => o.map(x => x.tagName + ':' + x.textContent));
      expect(JSON.stringify(opts) === JSON.stringify(['B:✓ Compact list', 'S:Roomy list', 'S:Cards']), 'options: ' + JSON.stringify(opts));
      expect(/^Assistant/.test(rows[1]) && /Started on the card/.test(rows[1]), 'second row: ' + rows[1]);
      expect(/^blau-catsup/.test(rows[2]) && /Quiet hours/.test(rows[2]), 'third row: ' + rows[2]);
      expect(!rows.some(r => /Just a note/.test(r)), 'a plain note shows');
    }],
    ['Person filter shows only that person', async p => {
      await p.click('#hsF [data-hw="blau-catsup"]'); await p.waitForTimeout(200);
      const rows = await p.$$eval('#hsList li', l => l.map(x => x.innerText));
      expect(rows.length === 1 && /Quiet hours/.test(rows[0]), 'filtered: ' + JSON.stringify(rows));
    }],
    ['Board filter: Personal shows only your own answers there', async p => {
      await p.click('#hsF [data-hb="personal"]'); await p.waitForTimeout(200);
      const rows = await p.$$eval('#hsList li', l => l.map(x => x.innerText));
      expect(rows.length === 1 && /Weekly/.test(rows[0]), 'personal: ' + JSON.stringify(rows));
      expect(!(await p.$('#hsF [data-hw]')), 'person filter shows with one person');
    }],
    ['Close shuts it', async p => {
      await p.click('#hsX'); await p.waitForTimeout(200);
      expect(!(await p.locator('#hist').isVisible()), 'still open');
    }],
    ['An answer keeps the question and the options offered', async (p, env) => {
      await p.click('#asks [data-task="q-a"][data-opt]');
      let n; for (let i = 0; i < 40 && !n; i++) { await p.waitForTimeout(100); n = Object.entries(env.board()?.notes || {}).find(([id, x]) => x.decision && x.taskId === 'q-a' && id !== 'h-3')?.[1]; }
      expect(n && n.q === 'Which layout should the card use?' && n.opts?.length === 2 && n.opts[0] === 'Compact', 'answer note: ' + JSON.stringify(n));
    }],
  ],
};
