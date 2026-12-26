// Lucas's view of Hachi: Blau's cards greyed and locked; a question routed to Lucas on Blau's card stays answerable.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const hold = async (p, loc) => { const b = await loc.boundingBox(); await p.mouse.move(b.x + 20, b.y + 20); await p.mouse.down(); await p.waitForTimeout(650); await p.mouse.up(); await p.waitForTimeout(200); };
const HACHI = 'hachi-org/tandem-hachi';
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
const part = b => Object.fromEntries(Object.entries(all.tasks).filter(([, t]) => (t.board || 'personal') === b));
const T = (o) => ({ board: 'hachi', status: 'todo', owner: 'ai', pri: 2, createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z', requestedBy: 'blau-catsup', ...o });
const people = { lucasmasuno: { name: 'Lucas' }, 'blau-catsup': { name: 'Blau' } };
const hachi = { meta: { people }, notes: {}, tasks: { ...part('hachi'),
  'x-blau': T({ title: 'Blau request' }),
  'x-forblau': T({ title: 'Lucas card asks Blau', requestedBy: 'lucasmasuno', status: 'waiting', owner: 'me', ask: { q: 'Blau, which host?', options: [{ label: 'Pages' }, { label: 'Cloud Run' }], for: ['blau-catsup'] } }),
  'x-ask': T({ title: 'Blau asks Lucas', status: 'waiting', owner: 'me', ask: { q: 'Which one?', options: [{ label: 'A' }, { label: 'B' }], for: ['lucasmasuno'] } }) } };
export default {
  title: "Owner: teammate's Hachi cards",
  open: { board: 'hachi', main: { meta: { ...all.meta, people, stores: ['hachi'] }, tasks: part('personal'), notes: {} }, repos: { [HACHI]: hachi } },
  steps: [
    ["Blau's card greyed and locked, Lucas's own not", async p => {
      if (await p.locator('[data-g="todo-queue"]').count()) { await p.click('[data-g="todo-queue"]'); await p.waitForTimeout(300); } 
      expect(await p.$eval('.row[data-id="x-blau"]', r => r.classList.contains('other')), 'Blau card not greyed');
      expect(!(await p.$eval('.row[data-id="t-todo1"]', r => r.classList.contains('other'))), 'own card greyed');
      await p.click('.row[data-id="x-blau"]');
      expect(/Blau's card/.test(await p.innerText('#sLock')), 'no lock bar'); await p.click('#sClose');
    }],
    ['A question routed to Lucas on Blau\'s card is answerable', async p => {
      expect(/Which one\?/.test(await p.innerText('body')), 'question not shown');
      expect(await p.isVisible('text=Needs your answer') || await p.isVisible('.ask button:has-text("A")'), 'not answerable');
    }],
    ["A question for Blau on Lucas's own card is greyed until held, with no extra button", async p => {
      const sec = p.locator('#asks .ask', { hasText: 'Blau, which host?' });
      if (!(await sec.isVisible())) await p.click('text=Waiting on Blau');
      expect(await sec.evaluate(e => e.classList.contains('other')), 'not greyed');
      expect(!(await sec.locator('text=Cloud Run').isVisible()), 'options shown before unlocking');
      expect(!(await sec.locator('button:has-text("Act on it")').count()), 'a button was added');
      await hold(p, sec);
      expect(await p.locator('#asks .ask', { hasText: 'Blau, which host?' }).locator('text=Cloud Run').isVisible(), 'options not shown after holding');
    }],
  ],
};
