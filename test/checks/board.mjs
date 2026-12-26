// The list, by next step: Your turn, Working now, Up next (with a More fold, Someday last), Done.
const expect = (c, msg) => { if (!c) throw new Error(msg); };
export default {
  title: 'Board list by next step',
  open: { board: 'hachi' },
  fullPage: true,
  steps: [
    ['Only the four sections show', async p => {
      const names = await p.$$eval('#groups .gh:not(.fold)', g => g.map(x => x.innerText.replace(/\s*\d+( older)?\s*[›⌄]?\s*$/, '').trim()));
      expect(names.every(n => ['Your turn', 'Working now', 'Up next', 'Done'].includes(n)), 'lanes: ' + names.join(', '));
      expect(!names.includes('In progress') && !names.includes('Someday'), 'extra lanes: ' + names.join(', '));
    }],
    ['Your task, the one in progress and the queue each in their section; More ends with Someday', async p => {
      if (await p.locator('[data-g="todo-queue"]').count()) { await p.click('[data-g="todo-queue"]'); await p.waitForTimeout(300); }
      const rows = k => p.$$eval(`#groups .group:has([data-g="${k}"]) .row`, l => l.map(r => r.innerText));
      const [mine, now, next] = [await rows('waiting'), await rows('doing'), await rows('todo')];
      expect(mine.some(r => /Sample normal task/.test(r)), 'your task not in Your turn: ' + mine.join(' | '));
      expect(now.some(r => /Build the card/.test(r) && !/Working now/.test(r)), 'in-progress task missing, or tagged twice: ' + now.join(' | '));
      expect(next.some(r => /Sample urgent task/.test(r)), 'queued task not in Up next: ' + next.join(' | '));
      expect(/someday idea/.test(next.at(-1)) && /Someday/.test(next.at(-1)), 'last row is not the Someday item');
    }],
  ],
};
