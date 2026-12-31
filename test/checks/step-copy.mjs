// Text to paste elsewhere is shown whole in the step, with a Copy button big enough for a thumb (AGY1 M2.2u, 31 Dec 2026).
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
const TX = 'Read Tandem card t-1. Then use the tandem CLI to add a note to that card saying: Phone "test" & OK. Tell me when it is done.';
all.tasks['t-copy'] = { title: '[Antigravity M2.2u] Test: ask Gemini for something from your phone (3 min)', board: 'personal', status: 'waiting', owner: 'me', pri: 1, doneAsk: true,
  ask: { q: 'Have you done this?', where: 'phone', why: 'only your phone can show that.', options: [{ label: 'Done', desc: 'Close this card' }, { label: 'Not yet', desc: 'Ask me again tomorrow' }], steps: [
    { text: 'On your iPhone, open the Antigravity app (Google\'s app for Gemini, not Tandem)' },
    { text: 'Start a new thread. For the computer choose Tandem Mac, and for the project choose Tandem' },
    { text: 'Copy this message, paste it there and send it: `' + TX + '`' },
    { text: 'Gemini will ask before it runs a command. Tap Approve each time' }] },
  createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z' };
export default {
  title: 'Copy button on text to paste',
  open: { board: 'personal', main: all },
  steps: [
    ['One Copy button, thumb-sized, inside the card', async p => {
      await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(400);
      const c = p.locator('.ask[data-tid="t-copy"]').first(), b = c.locator('[data-copy]');
      expect(await b.count() === 1, 'copy buttons: ' + await b.count());
      const r = await b.boundingBox(), k = await c.boundingBox();
      expect(r.height >= 44 && r.width >= 44, `size ${r.width}x${r.height}`);
      expect(r.x >= k.x && r.x + r.width <= k.x + k.width, 'button outside the card');
      await c.scrollIntoViewIfNeeded(); await c.screenshot({ path: new URL('../../shots/step-copy.png', import.meta.url).pathname });
    }],
    ['Tapping it copies exactly the text and leaves the question open', async p => {
      await p.evaluate(() => { window.__c = null; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.__c = t; } } }); });
      const c = p.locator('.ask[data-tid="t-copy"]').first();
      await c.locator('[data-copy]').tap(); await p.waitForTimeout(200);
      expect(await p.evaluate(() => window.__c) === TX, 'copied: ' + await p.evaluate(() => window.__c));
      expect(/Copied/.test(await p.locator('#toast').innerText()), 'no Copied message');
      expect(await c.locator('.opts .opt').count() === 2, 'the question changed');
    }],
    ['If the phone refuses, the text is selected instead', async p => {
      await p.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { throw new Error('no'); } } }));
      await p.locator('.ask[data-tid="t-copy"] [data-copy]').first().tap(); await p.waitForTimeout(200);
      expect(await p.evaluate(() => getSelection().toString().trim()) === TX, 'not selected');
    }],
  ],
};
