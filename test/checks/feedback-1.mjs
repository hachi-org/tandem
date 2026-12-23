// Feedback 19 Dec: "this tab only" switch, no second input in the Assistant panel, photos on the New task bar.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
const ask = (b, q) => ({ title: q, board: b, status: 'waiting', owner: 'me', pri: 2, ask: { q, options: [{ label: 'Done' }, { label: 'Not yet' }], ctx: 'To do: X\nWhy an assistant can\'t: sign-in' }, createdAt: '2026-12-18T00:00:00Z', updatedAt: '2026-12-18T00:00:00Z' });
all.tasks['t-qp'] = ask('personal', 'Personal question');
all.tasks['t-qh'] = ask('hachi', 'Hachi question');
all.tasks['t-qs'] = ask('personal', '2 sites waiting for sign-in');
Object.assign(all.tasks['t-qs'].ask, { where: 'mac', steps: [{ text: 'Sign in to DIPS (SGN1)', link: 'https://dips.example/login' }, { text: 'Sign in to **Bank**', link: 'javascript:alert(1)' }] });
export default {
  title: 'Tab-only questions, one input, photo paste, step guides',
  open: { board: 'personal', main: all },
  steps: [
    ['Both boards\' questions show by default', async p => {
      const t = await p.locator('#asks').innerText();
      expect(/Personal question/.test(t) && /Hachi question/.test(t), t);
      expect(/Why an assistant can't: sign-in/.test(t), 'context line: ' + t);
    }],
    ['A sign-in card shows numbered steps with links and where to do it', async p => {
      const card = p.locator('#asks .ask', { hasText: '2 sites waiting for sign-in' }).first();
      expect(await card.locator('ol.steps li').count() === 2, 'steps: ' + await card.innerText());
      expect(await card.locator('ol.steps a[href="https://dips.example/login"]').count() === 1, 'https link missing');
      expect(!(await card.locator('ol.steps a[href^="javascript"]').count()), 'unsafe link shown');
      expect(await card.locator('ol.steps b', { hasText: 'Bank' }).count() === 1, 'bold text');
      expect(/At the Mac/.test(await card.innerText()), 'where chip');
      await card.screenshot({ path: new URL('../../shots/signin-steps.png', import.meta.url).pathname });
    }],
    ['The switch (in the manual settings) keeps only this tab\'s', async p => {
      await p.click('.help'); await p.waitForTimeout(300); await p.click('#manSet'); await p.locator('#only input').click(); await p.click('#manX');
      const t = await p.locator('#asks').innerText();
      expect(/Personal question/.test(t) && !/Hachi question/.test(t), t);
      await p.reload(); await p.waitForTimeout(500);
      expect(await p.locator('#only input').isChecked(), 'switch not remembered');
      await p.click('.help'); await p.waitForTimeout(300); await p.click('#manSet'); await p.locator('#only input').click(); await p.click('#manX');
      expect(/Hachi question/.test(await p.locator('#asks').innerText()), 'switch off');
    }],
    ['One input only, with a photo button', async p => {
      expect(!(await p.locator('#queue textarea, #qin').count()), 'assistant panel still has an input');
      expect(await p.locator('#add [data-attach=new]').count() === 1, 'no + on the New task bar');
    }],
    ['Pasting a photo into New task waits in the bar; Add sends text and photo together', async (p, env) => {
      await p.route(/\/contents\/uploads\//, r => r.fulfill({ status: 201, contentType: 'application/json', body: '{"content":{"sha":"x"}}' }));
      await p.locator('#addin').fill('Fix this screen');
      await p.locator('#addin').focus();
      const paste = () => p.evaluate(async () => {
        const c = document.createElement('canvas'); c.width = c.height = 20; c.getContext('2d').fillRect(0, 0, 20, 20);
        const blob = await new Promise(r => c.toBlob(r, 'image/png'));
        const dt = new DataTransfer(); dt.items.add(new File([blob], 'shot.png', { type: 'image/png' }));
        document.getElementById('addin').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true }));
      });
      await paste(); await p.waitForTimeout(1500); await paste(); await p.waitForTimeout(1500);
      let b = env.board();
      expect(!Object.values(b.tasks).some(t => t.title === 'Fix this screen'), 'sent on paste');
      expect(await p.locator('#add .stg .stgi').count() === 2, 'thumbnails: ' + await p.locator('#add .stg .stgi').count());
      expect(await p.locator('#addin').inputValue() === 'Fix this screen', 'typed text lost');
      await p.locator('#add .stgi').first().click();
      expect(await p.locator('#add .stg .stgi').count() === 1, 'tap does not remove');
      await p.locator('#addin').fill('Fix this screen, see picture');
      await p.locator('#add button[type=submit]').click(); await p.waitForTimeout(2500);
      b = env.board(); const id = Object.keys(b.tasks).find(k => b.tasks[k].title === 'Fix this screen, see picture');
      const n = id && Object.values(b.notes).find(n => n.taskId === id && (n.images || []).length);
      expect(n && n.images.length === 1, 'task with 1 photo: ' + (n && n.images.length) + ' errs=' + env.errors.join(','));
      expect(!(await p.locator('#add .stg .stgi').count()), 'thumbnails not cleared');
    }],
    ['Other answer: pasted photo waits; typed text survives a refresh and a reload', async (p, env) => {
      await p.route(/\/contents\/uploads\//, r => r.fulfill({ status: 201, contentType: 'application/json', body: '{"content":{"sha":"x"}}' }));
      const inp = p.locator('textarea[data-other="t-qp"]');
      await inp.fill('half typed'); await inp.focus();
      await p.evaluate(async () => {
        const c = document.createElement('canvas'); c.width = c.height = 20; c.getContext('2d').fillRect(0, 0, 20, 20);
        const blob = await new Promise(r => c.toBlob(r, 'image/png'));
        const dt = new DataTransfer(); dt.items.add(new File([blob], 'shot.png', { type: 'image/png' }));
        document.querySelector('textarea[data-other="t-qp"]').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true }));
      });
      await p.waitForTimeout(1500);
      expect(!env.board().tasks['t-qp'].decision, 'answered on paste');
      await p.evaluate(() => render()); await p.waitForTimeout(200);          // what a background refresh does
      expect(await p.locator('textarea[data-other="t-qp"]').inputValue() === 'half typed', 'text lost on refresh');
      expect(await p.evaluate(() => document.activeElement && document.activeElement.dataset.other) === 't-qp', 'focus lost on refresh');
      await p.locator('.ask[data-tid="t-qp"]').screenshot({ path: new URL('../../shots/other-staged.png', import.meta.url).pathname });
      await p.reload(); await p.waitForTimeout(800);
      expect(await p.locator('textarea[data-other="t-qp"]').inputValue() === 'half typed', 'text lost on reload');
      expect(await p.locator('.ask[data-tid="t-qp"] .stg .stgi').count() === 1, 'photo lost on reload');
      await p.locator('[data-othersend="t-qp"]').click(); await p.waitForTimeout(2000);
      const b = env.board(), n = Object.values(b.notes).find(n => n.taskId === 't-qp' && (n.images || []).length);
      expect(n && /half typed/.test(n.text || n.decision || JSON.stringify(n)), 'answer with photo not saved: ' + JSON.stringify(n));
    }],
  ],
};
