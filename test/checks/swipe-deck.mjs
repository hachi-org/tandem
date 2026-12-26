// Tandem Test M4: swipe deck on a card (10+ samples, Interesting / Skip / Undo, votes kept on the phone, one result note).
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const until = async (f, msg, ms = 3000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return; await new Promise(r => setTimeout(r, 100)); } throw new Error(msg); };
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
const titles = ['月3万円で始める新NISAの組み方', '電気代を2割下げた家の共通点', '40代からの転職、最初の90日', '保険を見直して年6万円浮いた話', 'ふるさと納税で失敗しない3つの順番',
  '子どもの教育費、いつから貯める？', '格安SIMに替えて1年たった感想', '家計簿が続かない人の共通点', '賃貸と持ち家、10年後の差額', '副業の確定申告を30分で終える',
  '固定費チェックリスト（印刷用）', '老後2000万円は本当に必要か'];
const at = '2026-12-23T00:00:00Z';
all.tasks['t-swipe'] = { title: 'Title check: which would you open?', board: 'personal', status: 'todo', owner: 'ai', pri: 2, createdAt: at, updatedAt: at,
  swipe: { id: 'dtest1', title: 'Note titles', hint: 'Would you open this article?', kind: 'text', samples: titles.map((text, i) => ({ id: 's' + (i + 1), text, group: i % 3 === 2 ? 'Checklist' : 'Story' })) } };
all.tasks['t-swipe-img'] = { title: 'Thumbnail check', board: 'personal', status: 'todo', owner: 'ai', pri: 2, createdAt: at, updatedAt: at,
  swipe: { id: 'dtest2', title: 'Thumbnails', kind: 'image', samples: Array.from({ length: 10 }, (_, i) => ({ id: 'p' + (i + 1), image: `visuals/t-swipe-img/${['run-01', 'run-02', 'run-03', 'plain-shot', 'pin-shot'][i % 5]}.png`, text: 'Style ' + 'ABCDE'[i % 5] })) } };
const open = async (p, id) => {
  if (await p.locator('[data-g="todo-queue"][aria-expanded="false"]').count()) { await p.click('[data-g="todo-queue"]'); await p.waitForTimeout(300); }   // the More fold, when there is one
  await p.locator(`.row[data-id="${id}"]`).dispatchEvent('click'); await p.waitForTimeout(400);
};
const draft = (p, k = 'tandem.swipe.t-swipe.dtest1') => p.evaluate(k => JSON.parse(localStorage.getItem(k) || '{"votes":[]}'), k);
const count = p => p.innerText('#swN');
export default {
  title: 'Swipe deck on a card',
  open: { board: 'personal', main: all },
  steps: [
    ['The card offers the deck', async p => {
      await open(p, 't-swipe');
      const t = await p.innerText('#sSwipe');
      expect(/Swipe 12 samples/.test(t), 'no swipe button: ' + t);
    }],
    ['Deck opens on the first sample', async p => {
      await p.click('#sSwipe [data-swipe]'); await p.waitForTimeout(300);
      expect(await p.locator('#sw.show').count() === 1, 'deck not shown');
      expect(await count(p) === '1 / 12', await count(p));
      expect((await p.innerText('#swStage .swc.cur')).includes(titles[0]) && /open this article/.test(await p.innerText('#swH')), 'wrong first card');
      // three buttons fit at 390 px, each at least 56 px high, on screen
      const r = await p.locator('#swActs').evaluate(e => { const b = [...e.children].map(x => x.getBoundingClientRect()); return { ok: b.every(x => x.height >= 56 && x.right <= innerWidth && x.bottom <= innerHeight), fits: [...e.children].every(x => x.scrollWidth <= x.clientWidth) }; });
      expect(r.ok && r.fits, 'buttons: ' + JSON.stringify(r));
    }],
    ['Dragging right shows the Interesting stamp', async p => {
      const b = await p.locator('#swStage .swc.cur').boundingBox();
      await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down();
      await p.mouse.move(b.x + b.width / 2 + 80, b.y + b.height / 2 + 10, { steps: 6 });
      expect(Number(await p.locator('#swStage .swc.cur em.y').evaluate(e => getComputedStyle(e).opacity)) > 0.5, 'no stamp');
    }],
    ['Release past the edge votes Interesting', async p => {
      const b = await p.locator('#swStage .swc.cur').boundingBox();
      await p.mouse.move(b.x + b.width / 2 + 120, b.y + b.height / 2, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(400);
      const d = await draft(p);
      expect(d.votes.length === 1 && d.votes[0].id === 's1' && d.votes[0].v === 1, JSON.stringify(d));
      expect(await count(p) === '2 / 12', await count(p));
    }],
    ['A short drag snaps back without a vote', async p => {
      const b = await p.locator('#swStage .swc.cur').boundingBox();
      await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down();
      await p.mouse.move(b.x + b.width / 2 - 40, b.y + b.height / 2, { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(300);
      expect((await draft(p)).votes.length === 1 && await count(p) === '2 / 12', 'short drag voted');
    }],
    ['Skip, Interesting and Undo', async p => {
      await p.click('#swNo'); await p.waitForTimeout(300); await p.click('#swYes'); await p.waitForTimeout(300);
      expect(await count(p) === '4 / 12', await count(p));
      await p.click('#swUndo'); await p.waitForTimeout(200);
      const d = await draft(p);
      expect(await count(p) === '3 / 12' && d.votes.map(x => x.v).join() === '1,-1', JSON.stringify(d));
    }],
    ['Closing keeps the votes; the card shows progress', async p => {
      await p.click('#swX'); await p.waitForTimeout(300);
      expect(/2 of 12 judged/.test(await p.innerText('#sSwipe')), await p.innerText('#sSwipe'));
      await p.click('#sSwipe [data-swipe]'); await p.waitForTimeout(300);
      expect(await count(p) === '3 / 12', 'did not resume: ' + await count(p));
    }],
    ['Last card shows the result grouped', async p => {
      for (let i = 2; i < 12; i++) { await p.keyboard.press(i % 2 ? 'ArrowLeft' : 'ArrowRight'); await p.waitForTimeout(i < 6 ? 60 : 260); }   // fast taps during the fly-out still count
      await until(() => p.locator('#swRes').isVisible(), 'no result screen at ' + 'the last card');
      const t = await p.innerText('#swRes');
      expect(/6 of 12 interesting/.test(t) && /Checklist\s+2 \/ 4/.test(t) && /Story\s+4 \/ 8/.test(t), t);
    }],
    ['Result screen scrolls to the Send button', async p => {
      await p.locator('#swSend').scrollIntoViewIfNeeded();
      const r = await p.locator('#swSend').boundingBox();
      expect(r && r.y + r.height <= 844, 'Send off screen');
    }],
    ['Send writes one note with votes and groups', async (p, env) => {
      await p.click('#swSend');
      await until(() => Object.values(env.board().notes).some(n => n.taskId === 't-swipe' && n.swipe), 'no swipe note');
      const n = Object.values(env.board().notes).find(x => x.taskId === 't-swipe' && x.swipe);
      expect(n.deck === 'dtest1' && n.votes.length === 12 && n.votes.filter(x => x.v > 0).length === 6, JSON.stringify(n));
      expect(JSON.stringify(n.groups) === JSON.stringify([{ name: 'Story', liked: 4, judged: 8 }, { name: 'Checklist', liked: 2, judged: 4 }]), JSON.stringify(n.groups));
      expect(n.text === 'Swipe result "Note titles": 6 of 12 interesting (Story 4/8, Checklist 2/4)', n.text);
      expect(await p.locator('#sw.show').count() === 0, 'deck still open');
      await p.waitForTimeout(300);
      expect(/Answers sent/.test(await p.innerText('#sSwipe')), await p.innerText('#sSwipe'));
    }],
    ['A picture deck shows the picture', async p => {
      await p.click('#sClose'); await p.waitForTimeout(300);
      await open(p, 't-swipe-img');
      await p.click('#sSwipe [data-swipe]');
      await until(() => p.evaluate(() => (document.querySelector('#swStage .swc.cur img') || {}).naturalWidth > 0), 'picture did not load');
      // the picture stays inside the card's padding
      const r = await p.locator('#swStage .swc.cur .pic').boundingBox(), s = await p.locator('#swStage .swc.cur').boundingBox();
      expect(r.x >= s.x + 16 && r.x + r.width <= s.x + s.width - 16 && r.y >= s.y + 16 && r.y + r.height <= s.y + s.height - 16, 'picture spills out of the card: ' + JSON.stringify([r, s]));
    }],
  ],
};
