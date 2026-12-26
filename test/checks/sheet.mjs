// Rows open the task (no tick); the task sheet offers the three lanes as Status, Who and Priority under More, notes history kept.
const expect = (c, msg) => { if (!c) throw new Error(msg); };
export default {
  title: 'Task sheet: three statuses, no tick',
  open: { board: 'hachi' },
  steps: [
    ['Rows have no tick', async p => {
      if (await p.locator('[data-g="todo-queue"]').count()) { await p.click('[data-g="todo-queue"]'); await p.waitForTimeout(300); } 
      expect(await p.locator('[data-tick], .row .tick').count() === 0, 'a tick is still on the rows');
    }],
    ['Tapping a row opens the sheet with three statuses', async p => {
      await p.click('.row[data-id="t-todo1"]'); await p.waitForTimeout(400);
      const st = await p.$$eval('#sStatus button', b => b.map(x => x.textContent));
      expect(st.join(',') === 'To do,Waiting on you,Done', 'status: ' + st.join(','));
      expect(await p.locator('#sStatus [data-v=todo].on').count() === 1, 'To do not selected');
      expect(!(await p.isVisible('#sOwner')) && !(await p.isVisible('#sPri')), 'Who/Priority show without More');
      expect((await p.innerText('#sTop')) === 'Close', 'top button is not Close');
    }],
    ['More shows Who and Priority', async p => {
      await p.click('.more-opts summary'); await p.waitForTimeout(200);
      expect(await p.isVisible('#sOwner') && await p.isVisible('#sPri'), 'More did not open');
    }],
    ['A note shows in the task history', async p => {
      await p.fill('#sQ', 'Sample note from the test'); await p.click('#sQsend'); await p.waitForTimeout(400);
      expect(/Sample note from the test/.test(await p.innerText('#sQlist')), 'note not in the history');
    }],
    ['Done in the sheet marks it done', async (p, env) => {
      await p.click('#sStatus [data-v=done]');
      for (let i = 0; i < 30 && env.board()?.tasks['t-todo1'].status !== 'done'; i++) await p.waitForTimeout(100);
      const t = env.board().tasks['t-todo1'];
      expect(t.status === 'done' && t.doneAt, 'not saved as done');
      await p.click('#sClose'); await p.waitForTimeout(300);
    }],
    ['A task in progress shows its chip and keeps its status', async (p, env) => {
      await p.click('.row[data-id="t-doing"]'); await p.waitForTimeout(400);
      expect(/Working on it/.test(await p.innerText('#sNow')), 'no Working on it chip');
      await p.click('#sStatus [data-v=todo]'); await p.waitForTimeout(400);
      expect(env.board().tasks['t-doing'].status === 'doing', 'tapping To do changed an in-progress task');
      await p.click('#sClose'); await p.waitForTimeout(300);
    }],
    ['Keyboard: Enter on a row opens it', async p => {
      await p.focus('.row[data-id="t-todo2"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
      expect((await p.inputValue('#sTitle')) === 'Sample normal task', 'Enter did not open the row');
      await p.keyboard.press('Escape');
    }],
  ],
};
