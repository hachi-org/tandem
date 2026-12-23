// Enter makes a new line in every text box (confirming a Japanese conversion never sends); Cmd+Enter / Ctrl+Enter sends.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
all.tasks['t-qe'] = { title: 'Enter question', board: 'hachi', status: 'waiting', owner: 'me', pri: 2, ask: { q: 'Which one?', options: [{ label: 'A' }, { label: 'B' }] }, createdAt: '2026-12-23T00:00:00Z' };
const notes = env => Object.values(env.board().notes || {});
// what Safari sends for the Enter that confirms a conversion: isComposing may be false, keyCode is 229
const imeEnter = (sel, mods = {}) => p => p.evaluate(([s, m]) => document.querySelector(s).dispatchEvent(
  new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true, cancelable: true, ...m })), [sel, mods]);
export default {
  title: 'Enter is a new line, Cmd/Ctrl+Enter sends',
  open: { board: 'hachi', main: all },
  steps: [
    ['Other answer is a growing box; Enter makes a new line', async (p, env) => {
      const box = p.locator('textarea[data-other="t-qe"]');
      await box.scrollIntoViewIfNeeded(); await box.click(); await box.type('一行目'); await p.keyboard.press('Enter'); await box.type('二行目');
      expect(await box.inputValue() === '一行目\n二行目', 'value: ' + JSON.stringify(await box.inputValue()));
      expect((await box.evaluate(e => e.offsetHeight)) > 40, 'box did not grow');
      expect(!notes(env).some(n => n.taskId === 't-qe'), 'Enter sent the answer');
      await p.locator('.ask[data-tid="t-qe"]').scrollIntoViewIfNeeded();
    }],
    ['Cmd+Enter during a conversion does not send', async (p, env) => {
      await imeEnter('textarea[data-other="t-qe"]', { metaKey: true })(p);
      expect(!notes(env).some(n => n.taskId === 't-qe'), 'sent while converting');
    }],
    ['Cmd+Enter sends the Other answer', async (p, env) => {
      await p.locator('textarea[data-other="t-qe"]').press('Meta+Enter'); await p.waitForTimeout(600);
      const n = notes(env).find(n => n.taskId === 't-qe');
      expect(n && n.text === '一行目\n二行目', 'answer: ' + JSON.stringify(n && n.text));
    }],
    ['New task: Enter is a new line, Ctrl+Enter adds', async (p, env) => {
      const before = Object.keys(env.board().tasks).length;
      await p.click('#addin'); await p.locator('#addin').type('New one'); await p.keyboard.press('Enter');
      expect(Object.keys(env.board().tasks).length === before, 'Enter added the task');
      expect(/\n/.test(await p.locator('#addin').inputValue()), 'no new line');
      await p.locator('#addin').press('Control+Enter'); await p.waitForTimeout(600);
      expect(Object.keys(env.board().tasks).length === before + 1, 'Ctrl+Enter did not add');
    }],
    ['Task note: Enter is a new line, Cmd+Enter adds the note', async (p, env) => {
      await p.click('.row[data-id="t-todo2"]'); await p.waitForTimeout(400);
      await p.locator('#sQ').click(); await p.locator('#sQ').type('メモ'); await p.keyboard.press('Enter'); await p.locator('#sQ').type('続き');
      expect(!notes(env).some(n => n.taskId === 't-todo2' && /メモ/.test(n.text)), 'Enter sent the note');
      await p.locator('#sQ').press('Meta+Enter'); await p.waitForTimeout(600);
      expect(notes(env).some(n => n.taskId === 't-todo2' && n.text === 'メモ\n続き'), 'Cmd+Enter did not add the note');
    }],
  ],
};
