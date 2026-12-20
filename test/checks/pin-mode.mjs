// Tandem Test M1: feedback button and numbered pins on test screenshots (visuals attached with --test).
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const until = async (f, msg, ms = 3000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return; await new Promise(r => setTimeout(r, 100)); } throw new Error(msg); };
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
all.tasks['t-pins'] = { title: 'App check: settings screen', board: 'personal', status: 'todo', owner: 'ai', pri: 2, createdAt: '2026-12-18T00:00:00Z', updatedAt: '2026-12-18T00:00:00Z',
  visuals: [{ path: 'visuals/t-pins/pin-shot.png', caption: 'Test: settings, phone', test: true }, { path: 'visuals/t-pins/plain-shot.png', caption: 'Mockup' }] };
const notes = env => Object.values(env.board().notes).filter(n => n.taskId === 't-pins');
const open = async (p, i) => {
  if (await p.getAttribute('[data-g="todo-queue"]', 'aria-expanded') === 'false') { await p.click('[data-g="todo-queue"]'); await p.waitForTimeout(300); }   // assistant tasks wait in the Assistant queue fold
  await p.locator('.row[data-id="t-pins"]').dispatchEvent('click'); await p.waitForTimeout(400);
  await p.locator(`#sVis [data-view][data-i="${i}"]`).click();
  await until(() => p.evaluate(() => document.querySelector('#lbImg').naturalWidth > 0), 'picture did not load');
};
const close = async p => { await p.click('#lbX'); await p.waitForTimeout(200); await p.keyboard.press('Escape'); await p.waitForTimeout(300); };
// tap at x%, y% of the shown picture
const tap = async (p, x, y) => { const b = await p.locator('#lbPins').boundingBox(); await p.mouse.click(b.x + b.width * x / 100, b.y + b.height * y / 100); await p.waitForTimeout(150); };
export default {
  title: 'Pin feedback on test screenshots',
  open: { board: 'personal', main: all, failUploads: 1 },
  steps: [
    ['A plain picture has no feedback button', async p => {
      await open(p, 1);
      expect(await p.locator('#lbFb').isHidden(), 'button on a non-test picture');
    }],
    ['A test screenshot shows the button and its menu', async p => {
      await p.click('#lbP'); await until(() => p.locator('#lbFb').isVisible(), 'no button on the test screenshot');
      await p.click('#lbFb');
      const t = await p.innerText('#lbMenu');
      expect(/Looks good/.test(t) && /Something's off/.test(t) && /Pin feedback/.test(t), t);
    }],
    ['Looks good sends a one-tap note', async (p, env) => {
      await p.click('#lbMenu [data-fb="ok"]');
      await until(() => notes(env).some(n => n.verdict === 'ok' && n.sourceImage === 'visuals/t-pins/pin-shot.png'), 'no Looks good note');
    }],
    ['Pin mode: tap drops numbered pins with notes', async p => {
      await p.click('#lbFb'); await p.click('#lbMenu [data-fb="pin"]');
      expect(await p.locator('#lb.pinning').count() === 1, 'not in pin mode');
      await tap(p, 20, 15); await p.fill('#lbEdIn', 'Title is cut off'); await p.keyboard.press('Enter');
      await tap(p, 70, 50); await p.fill('#lbEdIn', 'Wrong colour');
      await tap(p, 50, 85); await p.fill('#lbEdIn', 'Button hidden by the bar');
      expect(await p.locator('#lbPins .pin').count() === 3, 'pins: ' + await p.locator('#lbPins .pin').count());
      expect((await p.innerText('#lbPinN')) === '3 pins', await p.innerText('#lbPinN'));
      expect(!(await p.locator('#lb').evaluate(e => e.classList.contains('zoom'))), 'tap zoomed the picture');
      // Delete sits fully on screen with its label centred (gap left vs right of the text within 2px)
      const d = await p.locator('#lbEdDel').evaluate(b => { const r = b.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(b); const t = g.getBoundingClientRect();
        return { right: r.right, vw: innerWidth, l: t.left - r.left, rr: r.right - t.right, fits: b.scrollWidth <= b.clientWidth }; });
      expect(d.right <= d.vw - 8 && d.fits && Math.abs(d.l - d.rr) <= 2, 'Delete off-centre: ' + JSON.stringify(d));
    }],
    ['Deleting pin 2 renumbers the rest', async p => {
      await p.locator('#lbPins [data-pin="1"]').click(); await p.click('#lbEdDel');
      const labels = await p.locator('#lbPins .pin').evaluateAll(b => b.map(x => x.getAttribute('aria-label')));
      expect(labels.length === 2 && labels[0] === 'Pin 1: Title is cut off' && labels[1] === 'Pin 2: Button hidden by the bar', labels.join(' / '));
    }],
    ['Closing keeps the draft; reopening restores it', async p => {
      await close(p);
      await open(p, 0);
      expect((await p.innerText('#lbFb')).includes('2'), 'no unsent-pins badge: ' + await p.innerText('#lbFb'));
      await p.click('#lbFb'); await p.click('#lbMenu [data-fb="pin"]');
      expect(await p.locator('#lbPins .pin').count() === 2, 'draft lost');
    }],
    ['A failed upload keeps the pins', async (p, env) => {
      await p.click('#lbPinGo'); await p.waitForTimeout(800);
      expect(await p.locator('#lb.pinning').count() === 1 && await p.locator('#lbPins .pin').count() === 2, 'pins lost after a failed upload');
      expect(!notes(env).some(n => n.pinFeedback), 'note saved although upload failed');
    }],
    ['Send uploads the marked picture and saves the pin note', async (p, env) => {
      await p.click('#lbPinGo');
      await until(() => notes(env).some(n => n.pinFeedback), 'no pin note saved', 5000);
      const n = notes(env).find(x => x.pinFeedback);
      expect(env.uploads.length === 1 && env.uploads[0].bytes.slice(0, 2).toString('hex') === 'ffd8', 'no JPEG uploaded');
      expect(n.images[0] === env.uploads[0].path && n.sourceImage === 'visuals/t-pins/pin-shot.png', JSON.stringify(n));
      expect(n.pins.length === 2 && n.pins[1].n === 2 && n.pins[1].text === 'Button hidden by the bar' && n.pins[1].y > 80, JSON.stringify(n.pins));
      expect(await p.locator('#lb.pinning').count() === 0, 'still in pin mode');
      fs.mkdirSync(new URL('../out/pin-mode/', import.meta.url), { recursive: true });
      fs.writeFileSync(new URL('../out/pin-mode/sent.jpg', import.meta.url), env.uploads[0].bytes);
      expect(!(await p.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('tandem.pins.')))), 'draft not cleared');
    }],
    ['Something\'s off sends a written note', async (p, env) => {
      await p.click('#lbFb'); await p.click('#lbMenu [data-fb="off"]');
      await p.fill('#lbOffIn', 'Spacing looks off'); await p.click('#lbOffGo');
      await until(() => notes(env).some(n => n.verdict === 'off' && n.text === 'Spacing looks off'), 'no Something\'s off note');
    }],
  ],
};
