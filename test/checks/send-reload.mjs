// An answer or a new task sent just before a reload is not lost: it waits on the phone and is sent on the next open.
// Pictures in a card's answer box sit above the text, like the New task box.
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const S = new URL('../../shots/', import.meta.url).pathname;
let sent = '[]';
const hold = async p => { await p.route(/\/contents\/data\/board\.json/, r => r.request().method() === 'PUT' ? undefined : r.fallback()); };   // PUTs never answer, like a page closed mid-save
export default {
  title: 'Sends survive a reload',
  open: { board: 'hachi' },
  steps: [
    ['Answer a card and add a task, then reload before GitHub answers', async (p, env) => {
      await p.waitForTimeout(500); await hold(p);
      await p.locator('.opt[data-task="q-a"][data-opt="Compact"]').first().click(); await p.waitForTimeout(1500);
      await p.locator('#addin').click(); await p.locator('#addin').fill('Typed just before a reload');
      await p.locator('#add button[type=submit]').click(); await p.waitForTimeout(300);
      expect(!env.saves.length, 'saved already: ' + env.saves);
      sent = await p.evaluate(() => localStorage.getItem('tandem.outbox')); const box = JSON.parse(sent || '[]');
      expect(box.length === 2, 'outbox: ' + box.length);
      await p.unroute(/\/contents\/data\/board\.json/); await p.reload(); await p.waitForTimeout(3000);
      const b = env.board();
      expect(b.tasks['q-a'].decision === 'Compact' && Object.values(b.notes).filter(n => n.taskId === 'q-a' && n.decision).length === 1, 'answer lost: ' + JSON.stringify(b.tasks['q-a'].decision));
      expect(Object.values(b.tasks).filter(t => t.title === 'Typed just before a reload').length === 1, 'task lost or doubled');
      expect(await p.evaluate(() => localStorage.getItem('tandem.outbox')) === '[]', 'outbox not emptied');
    }],
    ['Sent again after it was saved (page closed before it heard back): still one answer, one task', async (p, env) => {
      const b0 = env.board(), n0 = Object.keys(b0.notes).length, t0 = Object.keys(b0.tasks).length;
      await p.evaluate(q => localStorage.setItem('tandem.outbox', q), sent); await p.reload(); await p.waitForTimeout(3000);
      const b = env.board();
      expect(Object.keys(b.notes).length === n0 && Object.keys(b.tasks).length === t0, `doubled: notes ${n0}→${Object.keys(b.notes).length}, tasks ${t0}→${Object.keys(b.tasks).length}`);
      expect(await p.evaluate(() => localStorage.getItem('tandem.outbox')) === '[]', 'outbox not emptied');
    }],
    ['Pictures in a card answer box sit above the text', async p => {
      await p.evaluate(() => localStorage.setItem('tandem.drafts', JSON.stringify({ d: {}, s: { 'other:q-b': ['uploads/a.png', 'uploads/b.png'] } })));
      await p.reload(); await p.waitForTimeout(1200);
      const box = p.locator('div.other').filter({ has: p.locator('[data-other="q-b"]') }).first();
      const im = await box.locator('.stgi').first().boundingBox(), inp = await box.locator('textarea').boundingBox();
      expect(im && im.y + im.height <= inp.y + 1 && im.width >= 50, 'pictures not above: ' + JSON.stringify({ im, inp }));
      expect(inp.width > 200, 'text box squeezed: ' + inp.width);
      await box.screenshot({ path: S + 'answer-pics-top.png' });
    }],
  ],
};
