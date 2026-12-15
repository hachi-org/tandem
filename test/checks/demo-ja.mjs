// The Japanese demo (demo-ja/index.html): the same made-up Hachi board, with every word on screen in Japanese.
// Each step reads what is visible (text, placeholders, labels) and fails on any English word not in ALLOW.
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const ALLOW = new Set(['Tandem', 'Hachi', 'Dash', 'PR', 'Claude', 'Gemini', 'Firestore', 'Node', 'UI', 'UX', 'English', 'M1', 'M2', 'M3']);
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
  title: 'Demo in Japanese: every word on screen',
  open: { board: 'hachi', file: 'demo-ja/index.html' },
  steps: [
    ['Board: questions, lanes and the Assistant in Japanese', async (p, env) => {
      before = await p.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
      expect((await p.getAttribute('html', 'lang')) === 'ja', 'page language is not ja');
      const t = await p.innerText('#asks');
      expect(/一緒に決める · 1/.test(t) && /PR #251をマージ/.test(t), 'questions: ' + t.slice(0, 140));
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
      expect(/状態/.test(s) && /あなたの回答待ち/.test(s) && /担当/.test(s) && /優先度/.test(s), 'sheet: ' + s.slice(0, 200));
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
      await p.click('[data-task="q-merge"][data-opt="マージする"]'); await p.waitForTimeout(900);
      expect(!/PR #251をマージ/.test(await p.innerText('#asks')), 'merge question still open');
      expect(/回答しました/.test(await p.innerText('#toast')), 'toast: ' + await p.innerText('#toast'));
      expect(env.saves.length === 0 && env.reqs.length === 0, 'demo saved to GitHub');
      await noEnglish(p, 'the board after answering');
    }],
    ['Projects in Japanese', async p => {
      await p.click('#view [data-vw=projects]'); await p.waitForTimeout(400);
      const t = await p.innerText('#projects');
      expect(/各エージェントの本当のコスト/.test(t) && /件完了/.test(t), 'projects: ' + t.slice(0, 200));
      await noEnglish(p, 'Projects');
      await p.click('#view [data-vw=list]'); await p.waitForTimeout(300);
    }],
    ['アキとして見る: the teammate view in Japanese', async p => {
      await p.click('#demoAs'); await p.waitForTimeout(400);
      const t = await p.innerText('#asks');
      expect(/あなたへの質問 · 1/.test(t) && /夜間バックアップ/.test(t) && /ルーカスの回答待ち/.test(t), 'Aki view: ' + t.slice(0, 200));
      expect((await p.innerText('#demoAs')) === 'ルーカスとして見る', 'switch back label');
      await p.click('[data-wait]'); await p.waitForTimeout(300);
      await noEnglish(p, 'the teammate view');
    }],
    ['Links to the English demo; the real app settings are untouched', async p => {
      expect(/\/demo\/$/.test(await p.$eval('#demoLang', a => a.href)), 'English link');
      expect((await p.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))) === before, 'localStorage changed');
    }],
  ],
};
