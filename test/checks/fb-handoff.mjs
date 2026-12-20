// Tandem Test M2.2: a live test copy (fb.js) hands pins over in #fb=; the app asks first, then saves the note.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const until = async (f, msg, ms = 3000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return; await new Promise(r => setTimeout(r, 100)); } throw new Error(msg); };
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
all.tasks['t-live'] = { title: 'App check: settings page', board: 'personal', status: 'todo', owner: 'ai', pri: 2, createdAt: '2026-12-18T00:00:00Z', updatedAt: '2026-12-18T00:00:00Z' };
const b64 = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const base = { v: 1, task: 't-live', verdict: 'pin', text: '', url: 'https://example.test/app/settings', vw: 390, vh: 844, dpr: 3, ua: 'ios' };
const pins = [
  { n: 1, x: 20.5, y: 12, scrollY: 0, text: 'Title is cut off', el: { sel: 'main > h1', text: 'Settings' } },
  { n: 2, x: 70, y: 55.5, scrollY: 640, text: '<b>Wrong</b> colour' },
  { n: 3, x: 50, y: 92, scrollY: 640, text: 'Save button hidden by the bar' },
];
const notes = env => Object.values(env.board().notes).filter(n => n.taskId === 't-live');
// open the app with a hand-off link (reload keeps the sign-in from the first load)
const arrive = async (p, frag) => {
  await p.evaluate(f => { history.replaceState(null, '', location.pathname + f); location.reload(); }, frag);
  await p.waitForFunction(() => /Synced/.test(document.querySelector('#sync')?.textContent || ''));
  await p.waitForTimeout(300);
};
const toastSays = async (p, re) => until(async () => re.test(await p.innerText('#toast')), 'toast: ' + await p.innerText('#toast'));
export default {
  title: 'Feedback hand-off from a live test copy',
  open: { board: 'personal', main: all },
  steps: [
    ['Pins arrive: confirm sheet lists them, hash cleared', async p => {
      await arrive(p, '#fb=' + b64({ ...base, pins }));
      await until(() => p.locator('#fbh.show').count(), 'no confirm sheet');
      expect(await p.evaluate(() => location.hash) === '', 'hash not cleared');
      const t = await p.innerText('#fbh');
      expect(/Send 3 pins on “App check: settings page”\?/.test(t), t);
      expect(t.includes('<b>Wrong</b> colour') && t.includes('example.test/app/settings'), 'pin text not shown as plain text: ' + t);
      expect(await p.locator('#fbhList b').count() === 0, 'pin text rendered as HTML');
      const box = await p.locator('#fbh .box').boundingBox();
      expect(box.x >= 0 && box.x + box.width <= 390 && box.y + box.height <= 844, 'sheet off screen: ' + JSON.stringify(box));
    }],
    ['Nothing is saved before Send; Send saves a live pin note', async (p, env) => {
      expect(notes(env).length === 0, 'saved before Send');
      await p.click('#fbhGo');
      await until(() => notes(env).some(n => n.live), 'no live note saved', 5000);
      const n = notes(env).find(x => x.live);
      expect(n.feedback && n.pinFeedback && n.verdict === 'pin' && n.by === 'me' && n.state === 'queued', JSON.stringify(n));
      expect(n.url === base.url && n.vw === 390 && n.vh === 844 && n.dpr === 3 && n.ua === 'ios' && !n.images, JSON.stringify(n));
      expect(n.pins.length === 3 && n.pins[1].scrollY === 640 && n.pins[0].el.sel === 'main > h1' && n.pins[2].text === 'Save button hidden by the bar', JSON.stringify(n.pins));
      expect(n.text.split('\n')[0] === '1. Title is cut off', n.text);
      expect(await p.locator('#fbh.show').count() === 0, 'sheet still open');
    }],
    ['Cancel saves nothing', async (p, env) => {
      const before = notes(env).length;
      await arrive(p, '#fb=' + b64({ ...base, verdict: 'ok' }));
      await until(() => p.locator('#fbh.show').count(), 'no confirm sheet');
      expect(/Looks good/.test(await p.innerText('#fbhT')), await p.innerText('#fbhT'));
      await p.click('#fbhX'); await p.waitForTimeout(500);
      expect(notes(env).length === before, 'saved after Cancel');
    }],
    ["Something's off arrives as a written note", async (p, env) => {
      await arrive(p, '#fb=' + b64({ ...base, verdict: 'off', text: 'Spacing looks off' }));
      await until(() => p.locator('#fbh.show').count(), 'no confirm sheet');
      await p.click('#fbhGo');
      await until(() => notes(env).some(n => n.verdict === 'off' && n.text === 'Spacing looks off' && n.live && !n.pinFeedback), 'no off note');
    }],
    ['Unknown card: friendly toast, nothing saved', async (p, env) => {
      const before = Object.keys(env.board().notes).length;
      await arrive(p, '#fb=' + b64({ ...base, task: 't-nope', pins }));
      await toastSays(p, /can't see/);
      expect(await p.locator('#fbh.show').count() === 0 && Object.keys(env.board().notes).length === before, 'sheet or note for an unknown card');
    }],
    ['Malformed, out of range or oversized: toast, nothing saved', async (p, env) => {
      const before = Object.keys(env.board().notes).length;
      for (const frag of ['#fb=not-json!!', '#fb=' + b64({ ...base, pins: [{ ...pins[0], x: 400 }] }), '#fb=' + b64({ ...base, url: 'javascript:alert(1)', pins }),
        '#fb=' + b64({ ...base, pins: Array.from({ length: 13 }, () => pins[0]) })]) {
        await arrive(p, frag);
        await toastSays(p, /broken/);
        expect(await p.locator('#fbh.show').count() === 0 && await p.evaluate(() => location.hash) === '', 'sheet shown or hash kept for ' + frag.slice(0, 40));
      }
      await arrive(p, '#fb=' + 'A'.repeat(20000));
      await toastSays(p, /too long/);
      expect(Object.keys(env.board().notes).length === before, 'a bad link saved a note');
    }],
  ],
};
