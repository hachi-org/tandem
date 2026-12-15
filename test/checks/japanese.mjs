// Hachi board in Japanese (JA M1.2): Japanese project, task and question with a 'Merge it' option.
// Control words (Merge it, Project:, [Demo M1.1] tags) stay English; the app interface stays English.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const body = p => p.$eval('body', e => e.innerText);
function jaBoard() {
  const b = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
  Object.assign(b.tasks['p-demo'], { title: '[Demo] Project: 日本語のサンプルプロジェクト', notes: 'Hachi ボードのカードを日本語で書きます。アプリの画面は英語のままです。' });
  Object.assign(b.tasks['q-a'], { title: '[Demo M1.1] PR を確認してマージする', notes: 'テストはすべて通りました。' });
  b.tasks['q-a'].ask = { ...b.tasks['q-a'].ask, q: 'この PR をマージしますか?', options: [
    { label: 'Merge it', desc: '確認済みなのでマージします。Cloud Run に反映されます' },
    { label: 'Wait', desc: '今はマージせず、もう一度確認します' }] };
  Object.assign(b.tasks['t-doing'], { title: '[Demo M1.3] カードの表示を作る', notes: '進捗: 画面の下書きができました。' });
  return b;
}
export default {
  title: 'Hachi board in Japanese',
  open: { board: 'hachi', main: jaBoard() },
  steps: [
    ['Japanese question shows with Merge it', async p => {
      const t = await body(p);
      expect(/この PR をマージしますか/.test(t), 'Japanese question missing');
      expect(/Merge it/.test(t), 'Merge it label missing');
    }],
    ['Board shows Japanese titles and tags', async p => {
      const more = p.locator('.fy .more:last-child');
      if (await more.count()) { await more.click(); await p.waitForTimeout(300); }
      const t = await body(p);
      expect(/カードの表示を作る/.test(t), 'Japanese task title missing');
      expect(/M1\.3/.test(t) || /Build|Doing|doing/i.test(t), 'tag or English interface missing');
    }],
  ],
};
