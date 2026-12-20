// To do with no task of yours and nothing active (Tandem UX M4.1): a calm line, the header counts what is queued,
// and the Assistant queue row stays folded.
import { board } from './todo-mine-active.mjs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
export default {
  title: 'To do with only queued assistant work: a calm line and the fold',
  open: { board: 'personal', main: board({ mine: false }) },
  fullPage: true,
  steps: [
    ['Calm empty line, N queued in the header, the fold closed', async p => {
      const g = await p.innerText('#groups .group:has([data-g="todo"])');
      expect(/To do\s*4 queued/.test(g), 'header: ' + g.slice(0, 40));
      expect(/Nothing on your list right now\. Add a task below\./.test(g), 'no calm line: ' + g);
      expect(/Assistant queue · 3 queued · 1 Someday/.test(g) && !/Project: Tandem UX/.test(g), 'fold row: ' + g);
      expect(await p.locator('#groups .group:has([data-g="todo"]) .row').count() === 0, 'rows shown while folded');
    }],
  ],
};
