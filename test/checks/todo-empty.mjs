// Nothing of yours, nothing active and nothing that can start: Up next shows a calm line and the More fold stays closed.
import { board } from './todo-mine-active.mjs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const b = board({ mine: false });
for (const k of ['q-1', 'q-2', 'q-3', 'q-4', 'q-5', 'q-6']) b.tasks[k].needs = ['s-1'];
export default {
  title: 'Up next with nothing ready: a calm line and the fold',
  open: { board: 'personal', main: b },
  fullPage: true,
  steps: [
    ['Calm empty line, no empty sections, the fold closed', async p => {
      const g = await p.innerText('#groups');
      expect(/Nothing ready to start\. Add a task below\./.test(g), 'no calm line: ' + g);
      expect(!/Your turn|Working now/.test(g), 'an empty section shows: ' + g);
      expect(/More · 7 waiting · 1 Someday/.test(g) && !/Project: Tandem UX/.test(g), 'fold row: ' + g);
      expect(await p.locator('#groups .row').count() === 0, 'rows shown while folded');
    }],
  ],
};
