// Flow v2 phone checks (projects/dev-flow-trial/UAT.md 1-4), run on sample data.
const asks = p => p.$$eval('#asks .ask:not(.steer):not(.leaving)', s => s.map(x => x.innerText));
// wait up to 3 s for a condition (cards animate out before they leave the list)
const until = async (f, msg) => { for (let i = 0; i < 30; i++) { if (await f()) return; await new Promise(r => setTimeout(r, 100)); } throw new Error(msg); };
const steerCount = p => p.locator('#asks .steer:not(.leaving)').count();
const expect = (c, msg) => { if (!c) throw new Error(msg); };
export default {
  title: 'Flow v2: questions, Decide together, results',
  open: { board: 'hachi' },
  steps: [
    ['Questions show with chips and context', async p => {
      const a = await asks(p); expect(a.length === 2, `expected 2 questions, saw ${a.length}`);
      expect(await p.locator('#asks .chips.meta').first().isVisible(), 'role/size/door chips missing');
      expect(await p.locator('#asks .ctx').first().isVisible(), 'context line missing');
    }],
    ['1-tap answer removes the question', async p => {
      await p.click('[data-task="q-a"][data-opt="Compact"]');
      await until(async () => { const a = await asks(p); return a.length === 1 && !a[0].includes('layout'); }, 'answered question still in the list');
    }],
    ['Flag moves it to Decide together on Board', async p => {
      await p.click('[data-flag="q-b"]'); await p.waitForTimeout(400);
      expect((await asks(p)).length === 0, 'flagged question still in your questions');
      expect(await steerCount(p) === 1, 'Decide together does not hold 1 card');
      const t = await p.innerText('#asks');
      expect(/Decide together · 1/i.test(t) && /Questions for you · 0/i.test(t), 'section headings missing: ' + t.slice(0, 120));
      expect(await p.locator('#view [data-vw]').count() === 2, 'more than two view buttons');
    }],
    ['Return to owner puts it back', async p => {
      await p.click('[data-ret="q-b"]'); await p.waitForTimeout(400);
      expect((await asks(p)).length === 1, 'returned question not back in the list');
      expect(!/Decide together/i.test(await p.innerText('#asks')), 'empty Decide together heading still shows');
    }],
    ['Answer from Decide together closes it', async p => {
      await p.click('[data-flag="q-b"]'); await p.waitForTimeout(300);
      await p.click('#asks .steer [data-task="q-b"][data-opt="Quiet hours"]');
      await until(async () => await steerCount(p) === 0, 'Decide together did not empty');
    }],
    ['Saved answers reach the board data', async (p, env) => {
      await until(async () => env.board()?.tasks['q-b'].decision, 'answer not saved yet');
      const t = env.board().tasks;
      expect(t['q-a'].decision === 'Compact' && t['q-b'].decision === 'Quiet hours', 'decisions not saved');
    }],
    ['Result page shows the decisions table', async p => {
      await p.click('#view [data-vw=projects]'); await p.waitForTimeout(300);
      await p.click('[data-res="p-demo"]'); await p.waitForSelector('#rsDoc table', { timeout: 4000 });
      const txt = await p.$eval('#rsDoc table', t => t.innerText);
      expect(/D1/.test(txt) && /D2/.test(txt), 'table rows missing');
    }],
  ],
};
