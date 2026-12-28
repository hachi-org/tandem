// The Japanese demo (demo-ja/index.html): the same made-up Hachi board, with every word on screen in Japanese.
// Each step reads what is visible (text, placeholders, labels) and fails on any English word not in ALLOW.
const expect = (c, msg) => { if (!c) throw new Error(msg); };
// answering re-renders after a moment; in the full parallel run a fixed 900 ms was sometimes too short
const gone = (p, txt) => p.waitForFunction(t => !document.querySelector('#asks').innerText.includes(t), txt, { timeout: 5000 }).catch(() => {});
const ALLOW = new Set(['Tandem', 'Hachi', 'Dash', 'PR', 'Claude', 'Gemini', 'Firestore', 'Node', 'UI', 'UX', 'English', 'M1', 'M2', 'M3', 'CST1', 'ALR1', 'NTE1', 'SPD1']);
async function english(p) {
  const words = await p.evaluate(() => {
    const vis = el => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== 'hidden';
    const out = [document.body.innerText];
    for (const el of document.querySelectorAll('[placeholder],[aria-label],[title]')) if (vis(el)) for (const a of ['placeholder', 'aria-label', 'title']) { const v = el.getAttribute(a); if (v) out.push(v); }
    return out.join('\n').match(/[A-Za-z][A-Za-z0-9.]*/g) || [];
  });
  return [...new Set(words.filter(w => !ALLOW.has(w) && !/^M\d/.test(w) && w.length > 1))];
}
const noEnglish = async (p, where) => { const w = await english(p); expect(!w.length, `English on ${where}: ${w.join(', ')}`); };
let before = '';
export default {
  title: 'Demo in Japanese (just you): every word on screen',
  open: { board: 'hachi', file: 'demo-ja/index.html' },
  steps: [
    ['Board: questions, lanes and the Assistant in Japanese', async (p, env) => {
      before = await p.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
      expect((await p.getAttribute('html', 'lang')) === 'ja', 'page language is not ja');
      const t = await p.innerText('#asks');
      expect(/相談事項 · 1/.test(t) && /PR #251をマージ/.test(t), 'questions: ' + t.slice(0, 140));
      expect(/やること/.test(await p.innerText('#groups')), 'lanes not in Japanese');
      await noEnglish(p, 'the board');
      expect(env.reqs.length === 0, 'demo asked GitHub for files');
    }],
    ['Folded lanes and the done lane open in Japanese', async p => {
      await p.click('.gh[data-g="done"]'); await p.waitForTimeout(300);
      expect(/ドメインを更新する/.test(await p.innerText('#groups')), 'done lane did not open');
      await noEnglish(p, 'the done lane');
    }],
    ['A task with a question: sheet, More and note history', async p => {
      await p.click('.row[data-id="q-look"]'); await p.waitForTimeout(400);
      await p.click('#sheet details.more-opts summary'); await p.waitForTimeout(200);
      const s = await p.innerText('#sheet');
      expect(/状態/.test(s) && /回答待ち/.test(s) && /担当/.test(s) && /優先度/.test(s), 'sheet: ' + s.slice(0, 200));
      expect(/モックアップ/.test(s), 'note history missing');
      await noEnglish(p, 'the task sheet');
      await p.click('#sClose'); await p.waitForTimeout(300);
    }],
    ['A task in progress shows 作業中', async p => {
      await p.click('.row[data-id="s5"]'); await p.waitForTimeout(400);
      expect(/作業中/.test(await p.innerText('#sNow')), 'no 作業中 chip');
      await noEnglish(p, 'the in-progress sheet');
      await p.click('#sClose'); await p.waitForTimeout(300);
    }],
    ['Answering マージする works in memory', async (p, env) => {
      await p.click('[data-task="q-merge"][data-opt="マージする"]'); await gone(p, 'PR #251をマージ');
      expect(!/PR #251をマージ/.test(await p.innerText('#asks')), 'merge question still open');
      expect(/回答しました/.test(await p.innerText('#toast')), 'toast: ' + await p.innerText('#toast'));
      expect(env.saves.length === 0 && env.reqs.length === 0, 'demo saved to GitHub');
      await noEnglish(p, 'the board after answering');
    }],
    ['Projects in Japanese', async p => {
      await p.click('#view [data-vw=projects]'); await p.waitForTimeout(400);
      const t = await p.innerText('#projects');
      expect(/コストを見える化する[\s\S]*エージェントごとの実コスト[\s\S]*コストの通知/.test(t), 'projects: ' + t.slice(0, 200));
      await noEnglish(p, 'Projects');
      await p.click('[data-pg="p-spend"]'); await p.waitForTimeout(300);
      expect(/件完了/.test(await p.innerText('#projects')), 'project did not open'); await noEnglish(p, 'an open project');
      await p.click('[data-res="p-spend"]'); await p.waitForTimeout(400);
      expect(/いまできること/.test(await p.innerText('#rsDoc')), 'no Result page'); await noEnglish(p, 'the Result page');
      await p.click('#rsX'); await p.waitForTimeout(200);
      await p.click('#view [data-vw=list]'); await p.waitForTimeout(300);
    }],
    ['The swipe deck in Japanese', async p => {
      await p.click('.row[data-id="sw1"]'); await p.waitForTimeout(400);
      await p.click('#sSwipe [data-swipe]'); await p.waitForTimeout(300);
      expect(/1 \/ 10/.test(await p.innerText('#swN')) && /スキップ/.test(await p.innerText('#swActs')), 'deck'); await noEnglish(p, 'the swipe deck');
      await p.click('#swX'); await p.waitForTimeout(200); await p.click('#sClose'); await p.waitForTimeout(300);
    }],
    ['Personal tab: everyday tasks and a question from the Assistant', async p => {
      await p.click('#seg [data-b="personal"]'); await p.waitForTimeout(400);
      expect(await p.isVisible('#seg [data-b="personal"].on'), 'Personal tab not on');
      expect(!(await p.isVisible('#view')), 'Projects switch shows on Personal');
      await p.click('.gh[data-g="todo-queue"]'); await p.waitForTimeout(300);   // blocked and Someday cards fold under More
      const g = await p.innerText('#groups'), a = await p.innerText('#asks');
      expect(/歯医者の予約を取る/.test(g) && /確定申告の領収書を集める/.test(g) && /ジムを退会する/.test(g), 'personal lanes: ' + g.slice(0, 200));
      expect(/京都の宿/.test(a), 'personal question missing: ' + a.slice(0, 160));
      expect(/領収書を23枚/.test(await p.innerText('#queue')), 'assistant note missing');
      await noEnglish(p, 'the Personal tab');
      await p.click('[data-task="m-stay"][data-opt="町家の宿"]'); await gone(p, '京都の宿');
      expect(!/京都の宿/.test(await p.innerText('#asks')), 'personal question still open');
      await p.click('#seg [data-b="hachi"]'); await p.waitForTimeout(300);
    }],
    ['Just you: no teammate anywhere', async p => {
      expect(!(await p.isVisible('#demoAs')), 'teammate switch shows');
      expect(!/アキ/.test(await p.innerText('body')), 'Aki appears in the solo demo');
      expect(/\/demo-ja\/team\/$/.test(await p.$eval('#demoTeam', a => a.href)) && (await p.innerText('#demoTeam')) === 'チーム版', 'team link');
    }],
    ['Links to the English demo; the real app settings are untouched', async p => {
      expect(/\/demo\/$/.test(await p.$eval('#demoLang', a => a.href)), 'English link');
      expect((await p.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))) === before, 'localStorage changed');
    }],
  ],
};
