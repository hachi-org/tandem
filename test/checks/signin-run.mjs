// A sign-in run card (task.run, projects/sign-in/M1-RUN-CARD.md): checklist of steps with blurred screenshots, and the
// user's own step cards linked from it. A linked step whose card is done counts as done without the run being rewritten.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const ago = m => new Date(Date.now() - m * 6e4).toISOString();
const board = () => {
  const b = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
  const base = { board: 'personal', pri: 2, createdAt: ago(90), updatedAt: ago(20) };
  b.tasks['r-run'] = { ...base, title: '[Sign-in M2] Fill the sample drone registration', status: 'doing', owner: 'ai',
    visuals: [1, 2, 3].map(i => ({ path: `visuals/r-run/run-0${i}.png`, caption: ['Step 1: signed in', 'Step 2: aircraft details', 'Step 5: owner details'][i - 1] })),
    run: { site: 'Sample portal', url: 'https://example.com/portal', updatedAt: ago(5), steps: [
      { label: 'Signed in with 1Password autofill', state: 'done', shot: 'visuals/r-run/run-01.png' },
      { label: 'Filled maker, model and serial', state: 'done', shot: 'visuals/r-run/run-02.png' },
      { label: 'Verify identity (ID card)', state: 'user', taskId: 'r-id', where: 'phone' },
      { label: 'Pay the sample fee', state: 'user', taskId: 'r-pay', where: 'phone' },
      { label: 'Checked owner address and insurance', state: 'done', shot: 'visuals/r-run/run-03.png', note: 'Went on without stopping' },
      { label: 'Final review and submit', state: 'waiting', where: 'mac', note: 'After steps 3 and 4' },
    ] } };
  b.tasks['r-id'] = { ...base, title: '[Sign-in M2] Verify your identity on the sample portal', status: 'todo', owner: 'me', where: 'phone',
    ask: { q: 'Verified your identity?', where: 'phone', why: 'the portal checks your own ID card', steps: [{ text: 'Open the sample portal', link: 'https://example.com/portal' }, { text: 'Scan your ID card' }], options: [{ label: 'Done' }, { label: 'Not yet' }], plain: true } };
  b.tasks['r-pay'] = { ...base, title: '[Sign-in M2] Pay the sample fee', status: 'done', owner: 'me', where: 'phone', doneAt: ago(10) };
  return b;
};
export default {
  title: 'Sign-in run: steps, screenshots and your steps',
  open: { board: 'personal', main: board() },
  steps: [
    ['Board row shows the step count', async p => {
      await p.locator('.row[data-id="r-run"]').scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, 200)); await p.waitForTimeout(200);
      const r = await p.innerText('.row[data-id="r-run"]');
      expect(/4\/6 steps · 1 for you/.test(r), 'row chip: ' + r);
      expect(!/steps/.test(await p.innerText('.row[data-id="t-personal"]')), 'plain task got a run chip');
    }],
    ['Sheet shows the checklist', async p => {
      await p.click('.row[data-id="r-run"]'); await p.waitForTimeout(400);
      const r = await p.innerText('#sRun');
      expect(/Sample portal/.test(r) && /4 of 6 steps · 1 for you/.test(r), 'header: ' + r);
      expect(await p.locator('#sRun .run-list li').count() === 6, 'not 6 steps');
      expect(/On phone ›/.test(await p.innerText('#sRun li[data-runtask="r-id"]')), 'open step has no On phone ›');
      expect(/Done/.test(await p.innerText('#sRun li[data-runtask="r-pay"]')), 'done linked step not Done');
      expect(await p.locator('#sRun li:nth-child(4) .ri.done').count() === 1, 'done linked step icon');
      expect(/At Mac/.test(await p.innerText('#sRun li:nth-child(6)')), 'Mac step chip');
    }],
    ['Sheet bottom of the checklist', async p => {
      await p.locator('#sRun li:nth-child(6)').scrollIntoViewIfNeeded(); await p.waitForTimeout(200);
    }],
    ['Shot on step 2 opens that picture', async p => {
      await p.click('#sRun li:nth-child(2) [data-runshot]'); await p.waitForTimeout(400);
      expect(await p.locator('#lb.show').count() === 1, 'viewer not open');
      expect((await p.innerText('#lbN')) === '2 of 3', 'index: ' + await p.innerText('#lbN'));
      expect(/aircraft/.test(await p.innerText('#lbC')), 'caption: ' + await p.innerText('#lbC'));
    }],
    ['Open step opens your step card', async p => {
      await p.click('#lbX'); await p.waitForTimeout(200);
      await p.click('#sRun li[data-runtask="r-id"]'); await p.waitForTimeout(400);
      expect(/Verify your identity/.test(await p.inputValue('#sTitle')), 'linked card not opened');
      expect(/Scan your ID card/.test(await p.innerText('#sAsk')), 'guide missing');
    }],
  ],
};
