// The Hachi Board signed in as the teammate: their questions first, the owner's folded, their areas first in Up next.
// Owner lucasmasuno decides business/ui/ux; blau-catsup decides architecture/system (meta.people).
import forYouBoard from '../for-you-board.mjs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const data = forYouBoard(); data.tasks['t-low'].role = data.tasks['t-todo2'].role;
export default {
  title: 'Board: teammate view',
  open: { board: 'hachi', me: 'blau-catsup', main: false, repos: { 'hachi-org/tandem-hachi': data } },   // a teammate reads the Hachi repo
  steps: [
    ['Teammate sees their question, the owner\'s folded', async p => {
      const t = await p.innerText('#asks');
      expect(/Questions for you · 1/i.test(t) && !/Which layout/.test(t), 'wrong questions for teammate: ' + t.slice(0, 160));
      expect(/Waiting on Lucas\s*1 question/.test(t), 'no "Waiting on Lucas" row');
    }],
    ['Waiting on Lucas opens and closes', async p => {
      await p.click('#asks [data-wait]'); await p.waitForTimeout(300);
      expect(/Which layout/.test(await p.innerText('#asks')), 'owner question did not open');
      await p.click('#asks [data-wait]'); await p.waitForTimeout(300);
      expect(!/Which layout/.test(await p.innerText('#asks')), 'owner question did not fold');
    }],
    ['Their areas come first in Up next, with a chip', async p => {
      if (await p.locator('[data-g="todo-queue"]').count()) { await p.click('[data-g="todo-queue"]'); await p.waitForTimeout(300); } 
      const ids = await p.$$eval('#groups .group:has([data-g="todo"]) .row', r => r.map(x => x.dataset.id));
      expect(ids.indexOf('t-low') > -1 && ids.indexOf('t-low') < ids.indexOf('t-todo1'), 'order: ' + ids.join(','));
      expect(ids.includes('t-todo2') && await p.locator('#groups .group:has([data-g="waiting"]) .row[data-id="t-todo2"]').count() === 0, "the owner's own task shows as the teammate's turn");
      expect(/Architecture/.test(await p.innerText('.row[data-id="t-low"]')), 'no Architecture chip');
    }],
    ['Teammate answers in one tap; the follow-up is theirs', async (p, env) => {
      await p.click('#asks [data-task="q-b"][data-opt]');
      for (let i = 0; i < 40 && !env.board('hachi-org/tandem-hachi')?.tasks['q-b'].decision; i++) await p.waitForTimeout(100);
      const t = env.board('hachi-org/tandem-hachi').tasks['q-b'];
      expect(t.decision && t.decidedBy === 'blau-catsup', 'answer not saved as blau-catsup');
      expect(t.requestedBy === 'blau-catsup', 'follow-up not handed to the teammate\'s own assistant: ' + t.requestedBy);
    }],
  ],
};
