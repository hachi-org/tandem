// The manual: a small round button opens it in a pane over the board; every picture loads; Esc closes it.
const expect = (c, msg) => { if (!c) throw new Error(msg); };
export default {
  title: 'Manual button and pane',
  open: { board: 'hachi' },
  steps: [
    ['Button sits at the top right without covering the title', async p => {
      const b = await p.locator('#helpBtn').boundingBox(), h = await p.locator('h1').boundingBox();
      expect(b && b.width >= 36 && b.height >= 36, 'button too small: ' + JSON.stringify(b));
      expect(b.x + b.width <= 390 && b.x > h.x + h.width, 'button overlaps the title or leaves the screen');
      expect(await p.getAttribute('#helpBtn', 'aria-label') === 'Open the Tandem manual', 'button has no label');
    }],
    ['Opens the manual with every picture loaded', async p => {
      await p.click('#helpBtn');
      await p.waitForSelector('#man.show', { timeout: 3000 });
      const f = p.frameLocator('#manF');
      await f.locator('h1').waitFor({ timeout: 5000 });
      expect(/Tandem manual/.test(await f.locator('h1').innerText()), 'manual title missing');
      const frame = p.frames().find(x => /manual\/index\.html/.test(x.url()));
      const bad = await frame.evaluate(async () => {
        const imgs = [...document.images]; for (const i of imgs) i.loading = 'eager';
        await Promise.all(imgs.map(i => i.decode().catch(() => null)));
        return { n: imgs.length, broken: imgs.filter(i => !i.naturalWidth).map(i => i.getAttribute('src')) };
      });
      expect(bad.n >= 8, 'expected at least 8 pictures, saw ' + bad.n);
      expect(!bad.broken.length, 'pictures not loading: ' + bad.broken.join(', '));
      for (const id of ['what', 'use', 'ai', 'setup', 'faq']) expect(await f.locator('#' + id).count() === 1, 'section missing: ' + id);
    }],
    ['Esc closes it and focus returns to the button', async p => {
      await p.keyboard.press('Escape');
      await p.waitForSelector('#man.show', { state: 'detached', timeout: 2000 }).catch(() => {});
      expect(!(await p.locator('#man').evaluate(e => e.classList.contains('show'))), 'pane still open');
      expect(await p.evaluate(() => document.activeElement && document.activeElement.id) === 'helpBtn', 'focus not back on the button');
    }],
  ],
};
