// The UAT preview copy: test board only, banner shows, fb.js's round button replaces the old Feedback pill
// and hands pins to the signed-in app (../#fb=), never saving to any board itself.
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const fb = (p, id) => p.locator('#tandem-fb').locator('#' + id);
const payload = u => JSON.parse(Buffer.from(new URL(u).hash.replace(/^#fb=/, ''), 'base64url').toString('utf8'));
export default {
  title: 'UAT preview: test board and the feedback button',
  open: { board: 'hachi', file: 'preview/index.html' },
  steps: [
    ['Reads the test board, never the live one', async (p, env) => {
      expect(env.files.length && env.files.every(f => f === 'data/uat-board.json'), 'files read: ' + env.files.join(', '));
      expect(await p.locator('#uatbar').isVisible(), 'preview banner missing');
      expect(!(await p.locator('#uatOpen').isVisible()), 'old Feedback pill still shown');
      await fb(p, 'fab').waitFor();
    }],
    ['Round button sits above the New task bar', async p => {
      await p.click('#view [data-vw=projects]');
      await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(200);
      const b = await fb(p, 'fab').boundingBox(), bar = await p.locator('#add').boundingBox();
      expect(b.y + b.height <= bar.y, `button ${Math.round(b.y + b.height)} overlaps the New task bar ${Math.round(bar.y)}`);
    }],
    ['Pins hand off to the signed-in app, on the Tandem Test card', async (p, env) => {
      await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(150);
      await fb(p, 'fab').tap(); await fb(p, 'menu').locator('[data-v=pin]').tap();
      await p.touchscreen.tap(120, 200); await fb(p, 'edIn').fill('Sample pin from the test');
      await Promise.all([p.waitForURL(/#fb=/), fb(p, 'go').tap()]);
      const j = payload(p.url());
      expect(!/\/preview\//.test(new URL(p.url()).pathname), 'did not leave the preview copy: ' + p.url());
      expect(j.task === 't-1797671477140p' && j.verdict === 'pin' && j.pins.length === 1 && j.pins[0].text === 'Sample pin from the test' && /\/preview\/index\.html$/.test(j.url), 'payload: ' + JSON.stringify(j));
      expect(!env.saves.length, 'the preview copy saved by itself: ' + env.saves.join(', '));
    }],
  ],
};
