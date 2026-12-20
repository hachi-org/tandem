// The list: three lanes, To do order (yours, then what an assistant is on now; queued work and Someday in the Assistant queue fold).
const expect = (c, msg) => { if (!c) throw new Error(msg); };
export default {
  title: 'Board list: lanes and To do order',
  open: { board: 'hachi' },
  fullPage: true,
  steps: [
    ['Only three lanes show', async p => {
      const names = await p.$$eval('#groups .gh:not(.fold)', g => g.map(x => x.innerText.replace(/\s*\d+( older)?\s*[›⌄]?\s*$/, '').trim()));
      expect(names.every(n => ['Waiting on you', 'To do', 'Done'].includes(n)), 'lanes: ' + names.join(', '));
      expect(!names.includes('In progress') && !names.includes('Someday'), 'extra lanes: ' + names.join(', '));
    }],
    ['To do: yours, then in progress; the queue opens with Someday last', async p => {
      await p.click('[data-g="todo-queue"]'); await p.waitForTimeout(300); 
      const rows = await p.$$eval('#groups .group', g => { const s = g.find(x => /To do/.test(x.querySelector('.gh').innerText)); return [...s.querySelectorAll('.row')].map(r => r.innerText); });
      const mine = rows.findIndex(r => /Sample normal task/.test(r)), working = rows.findIndex(r => /Build the card/.test(r) && /Working now/.test(r)), queued = rows.findIndex(r => /Sample urgent task/.test(r));
      expect(working > -1, 'in-progress task missing its tag');
      expect(mine > -1 && mine < working && working < queued, 'order: ' + rows.map(r => r.split('\n')[0]).join(' | '));
      expect(/someday idea/.test(rows.at(-1)) && /Someday/.test(rows.at(-1)), 'last row is not the Someday item');
    }],
  ],
};
