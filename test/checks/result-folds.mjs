// RSP1 M4.2: the result page folds older pictures, older changes and the pre-Japanese rows (<details> in RESULT.md).
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const shot = (p, n) => p.screenshot({ path: new URL(`../out/result-folds/shot-${n}.png`, import.meta.url).pathname });
export default {
  title: 'Result page: folded history and pictures',
  open: { board: 'hachi' },
  steps: [
    ['Folds start closed and show their counts', async p => {
      await p.click('#view [data-vw=projects]'); await p.waitForTimeout(300);
      await p.click('[data-res="p-demo"]'); await p.waitForSelector('#rsDoc .fold', { timeout: 4000 });
      const f = await p.$$eval('#rsDoc details.fold', d => d.map(x => ({ open: x.open, sum: x.querySelector('summary').innerText, items: x.querySelectorAll('li,img').length })));
      expect(f.length === 3, `expected 3 folds, saw ${f.length}`);
      expect(f.every(x => !x.open), 'a fold starts open');
      expect(/変更履歴（ほか 2 件）/.test(f[1].sum) && f[1].items === 2, 'changes fold wrong: ' + JSON.stringify(f[1]));
      expect(f[0].items === 2, 'picture fold should hold 2 pictures');
      expect(await p.evaluate(() => window.__xss) === undefined, 'script in a fold summary ran');
      expect(!(await p.$eval('#rsDoc', d => d.innerText)).includes('<details>'), 'raw <details> text shows');
      await p.locator('#rsDoc details.fold').nth(0).evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(200);
      await shot(p, 'closed');
    }],
    ['Tapping a fold opens it; the end of the page is not hidden', async p => {
      for (const i of [0, 1, 2]) await p.locator('#rsDoc details.fold summary').nth(i).click();
      expect((await p.$$eval('#rsDoc details.fold', d => d.filter(x => x.open).length)) === 3, 'folds did not open');
      await p.locator('#rsDoc details.fold').nth(1).evaluate(e => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(300);
      await shot(p, 'open');
      await p.$eval('#rsDoc', d => d.closest('.doc').scrollTo(0, 1e6)); await p.waitForTimeout(300);
      await shot(p, 'bottom');
    }],
  ],
};
