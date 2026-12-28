// The Japanese team demo (demo-ja/team/index.html): the same made-up Hachi board, with every word on screen in Japanese.
// Each step reads what is visible (text, placeholders, labels) and fails on any English word not in ALLOW.
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const ALLOW = new Set(['Tandem', 'Hachi', 'Dash', 'PR', 'Claude', 'Gemini', 'Firestore', 'Node', 'UI', 'UX', 'English', 'CST1', 'ALR1', 'NTE1', 'SPD1', 'M1', 'M2', 'M3']);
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
  title: 'Demo in Japanese (team): the teammate view',
  open: { board: 'hachi', file: 'demo-ja/team/index.html' },
  steps: [
    ['Your view: the question for Aki folds under Waiting on Aki', async p => {
      expect(/アキ.*の回答待ち/.test(await p.innerText('#asks')), 'no question for Aki: ' + (await p.innerText('#asks')).slice(0, 200));
      await noEnglish(p, 'the team board');
    }],
    ['アキさん視点: only Hachi and the question for Aki', async p => {
      await p.click('#demoAs'); await p.waitForTimeout(400);
      const t = await p.innerText('#asks');
      expect(/あなた宛ての質問 · 1/.test(t) && /夜間バックアップ/.test(t), 'Aki view: ' + t.slice(0, 200));
      expect((await p.innerText('#demoAs')) === '自分の視点', 'switch back label');
      expect(!(await p.isVisible('#seg [data-b="personal"]')), 'Aki sees the Personal tab');
      await p.click('[data-wait]'); await p.waitForTimeout(300);
      expect(/ルーカスさんの回答待ち/.test(await p.innerText('#asks')), 'no ルーカスさんの回答待ち');
      await noEnglish(p, 'the teammate view');
    }],
    ['Links: solo version and the English team demo', async p => {
      expect(/\/demo-ja\/$/.test(await p.$eval('#demoTeam', a => a.href)) && (await p.innerText('#demoTeam')) === '1人版', 'solo link');
      expect(/\/demo\/team\/$/.test(await p.$eval('#demoLang', a => a.href)), 'English link');
    }],
  ],
};
