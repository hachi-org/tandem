// Tandem Test M2.2: pins handed over while signed out wait through the sign-in, then the confirm sheet shows.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const until = async (f, msg, ms = 3000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return; await new Promise(r => setTimeout(r, 100)); } throw new Error(msg); };
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
all.tasks['t-live'] = { title: 'App check: settings page', board: 'personal', status: 'todo', owner: 'ai', pri: 2, createdAt: '2026-12-18T00:00:00Z', updatedAt: '2026-12-18T00:00:00Z' };
const p0 = { v: 1, task: 't-live', verdict: 'pin', text: '', url: 'https://example.test/app/settings', vw: 390, vh: 844, dpr: 3, ua: 'ios', pins: [{ n: 1, x: 30, y: 40, scrollY: 0, text: 'Label overlaps the icon' }] };
export default {
  title: 'Feedback hand-off while signed out',
  open: { board: 'personal', main: all, signedOut: true, hash: '#fb=' + Buffer.from(JSON.stringify(p0)).toString('base64url') },
  steps: [
    ['Signed out: sign-in screen says why, hash cleared', async p => {
      expect(/Sign in with GitHub to send your feedback/.test(await p.innerText('#signin')), await p.innerText('#signin'));
      expect(await p.evaluate(() => location.hash) === '', 'hash not cleared');
    }],
    ['After sign-in the confirm sheet shows and Send saves', async (p, env) => {
      await p.evaluate(() => { history.replaceState(null, '', location.pathname + '#at=test-token&rt=test&exp=28800'); location.reload(); });
      await p.waitForFunction(() => /Synced/.test(document.querySelector('#sync')?.textContent || ''));
      await until(() => p.locator('#fbh.show').count(), 'no confirm sheet after sign-in');
      expect(/Send 1 pin on/.test(await p.innerText('#fbhT')), await p.innerText('#fbhT'));
      await p.click('#fbhGo');
      await until(() => Object.values(env.board().notes).some(n => n.live && n.taskId === 't-live' && n.pins?.[0]?.text === 'Label overlaps the icon'), 'no note saved');
    }],
  ],
};
