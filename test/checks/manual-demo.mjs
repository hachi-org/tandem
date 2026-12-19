// The Manual: a small settings icon holds "このタブの質問だけ表示"; the demo link lives in 使い方; no extra header buttons.
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const S = new URL('../../shots/', import.meta.url).pathname;
export default {
  title: 'Manual: settings icon and demo link',
  open: { board: 'hachi' },
  steps: [
    ['Header has only the title, a settings icon and Close, all on one line', async p => {
      await p.emulateMedia({ colorScheme: 'dark' });
      await p.click('.help'); await p.waitForTimeout(500);
      expect(!(await p.locator('#manNew, #manDemo').count()), 'old header buttons still there');
      const t = await p.locator('#man .top b').boundingBox(), g = await p.locator('#manSet').boundingBox(), x = await p.locator('#manX').boundingBox();
      expect(Math.abs(t.y - g.y) < 20 && Math.abs(g.y - x.y) < 4 && t.height < 30, `not one line: ${t.y}/${t.height} ${g.y} ${x.y}`);
      expect(await p.locator('#mset').isHidden(), 'settings open by default');
      await p.screenshot({ path: S + 'manual-top.png' });
    }],
    ['The settings icon opens the This tab only switch, and it works', async p => {
      await p.click('#manSet'); await p.waitForTimeout(200);
      expect(await p.locator('#mset #only').isVisible(), 'switch not in settings');
      await p.screenshot({ path: S + 'manual-settings.png' });
      await p.locator('#only input').click();
      expect(await p.evaluate(() => localStorage.getItem('tandem.only')) === '1', 'not saved');
      await p.locator('#only input').click();
      expect(await p.evaluate(() => localStorage.getItem('tandem.only')) === '0', 'not turned off');
    }],
    ['Board screen has no switch above the tabs', async p => {
      await p.click('#manX'); await p.waitForTimeout(200);
      const o = await p.locator('.wrap #only').count();
      expect(!o, 'switch still on the board screen');
      await p.screenshot({ path: S + 'board-top.png' });
    }],
    ['The demo link is in 使い方 and points at demo-ja/', async p => {
      await p.click('.help'); await p.waitForTimeout(600);
      const f = p.frameLocator('#manF');
      const a = f.locator('#use ~ p.demo a').first();
      expect(await a.count(), 'no demo link in 使い方');
      expect(/\/demo-ja\/$/.test(await a.evaluate(e => e.href)), 'href: ' + await a.evaluate(e => e.href));
    }],
  ],
};
