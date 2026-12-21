// New task composer in the style of Claude's input: pictures on top, text, then + / assistant chip / mic / send.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const S = new URL('../../shots/', import.meta.url).pathname;
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
all.meta = { ...(all.meta || {}), capacityBy: { lucasmasuno: { at: 1, claude: { left: 80, models: [{ id: 'opus', label: 'Opus' }, { id: 'sonnet', label: 'Sonnet' }] }, gemini: { left: 90, models: [{ id: 'gemini-4-neon-high', label: 'Neon (High)' }, { id: 'gemini-4-neon-low', label: 'Neon (Low)' }] } }, 'blau-catsup': { at: 1, codex: { left: 50 } } } };
const paste = p => p.evaluate(async () => {
  const c = document.createElement('canvas'); c.width = c.height = 40; const g = c.getContext('2d'); g.fillStyle = '#6a8'; g.fillRect(0, 0, 40, 40);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const dt = new DataTransfer(); dt.items.add(new File([blob], 'shot.png', { type: 'image/png' }));
  document.getElementById('addin').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true }));
});
export default {
  title: 'New task composer',
  open: { board: 'personal', main: all },
  steps: [
    ['Before a tap: one line with + / text / Any / mic, nothing covered', async p => {
      await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(300);
      for (const s of ['#add textarea#addin', '#add [data-attach=new]', '#add #whoL'])
        expect(await p.locator(s).isVisible(), 'missing ' + s);
      expect(!(await p.locator('#add button[type=submit]').isVisible()), 'send shown while closed and empty');
      expect(await p.locator('#who option').count() === 7, 'options: ' + await p.locator('#who option').count());
      expect((await p.locator('#whoL span').innerText()).trim() === 'Any', 'chip: ' + await p.locator('#whoL span').innerText());
      const bx = await p.locator("#add").boundingBox(), att = await p.locator('#add [data-attach=new]').boundingBox(), tx = await p.locator('#addin').boundingBox();
      expect(bx.height <= 60 && Math.abs((att.y + att.height / 2) - (tx.y + tx.height / 2)) < 4, `not one line: bar ${bx.height}px`);
      await p.locator('#add').screenshot({ path: S + 'composer-empty.png' });
      await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(300);
      const els = await p.locator('.wrap > *:visible').all(); const last = await els[els.length - 1].boundingBox(), bar = await p.locator('#add').boundingBox();
      expect(last.y + last.height <= bar.y - 4, `content ends ${last.y + last.height}, bar at ${bar.y}`);
      await p.screenshot({ path: S + 'composer-page.png' });
    }],
    ['A tap opens it to two rows with the send button; a tap elsewhere closes it again', async p => {
      await p.locator('#addin').click(); await p.waitForTimeout(200);
      expect(await p.locator('#add button[type=submit]').isVisible() && (await p.locator('#add').boundingBox()).height > 80, 'did not open');
      await p.locator('#add').screenshot({ path: S + 'composer-open.png' });
      await p.mouse.click(200, 300); await p.waitForTimeout(200);
      expect((await p.locator('#add').boundingBox()).height <= 60, 'did not close');
      await p.locator('#addin').click(); await p.waitForTimeout(200);
    }],
    ['Pictures sit on top, text grows, Enter on a phone is a new line', async p => {
      await p.route(/\/contents\/uploads\//, r => r.fulfill({ status: 201, contentType: 'application/json', body: '{"content":{"sha":"x"}}' }));
      await p.locator('#addin').focus(); await paste(p); await p.waitForTimeout(1200); await paste(p); await p.waitForTimeout(1200);
      await p.locator('#addin').type('Check this screen');
      await p.keyboard.press('Enter'); await p.locator('#addin').type('and the second one');
      expect(/\n/.test(await p.locator('#addin').inputValue()), 'Enter did not make a new line');
      const im = await p.locator('#add .stg .stgi').first().boundingBox(), tx = await p.locator('#addin').boundingBox();
      expect(im && im.y + im.height <= tx.y + 2 && im.width >= 60, 'pictures not above the text');
      expect(await p.locator('#add').evaluate(e => e.classList.contains('ready')), 'send not lit');
      await p.locator('#add').screenshot({ path: S + 'composer-full.png' });
    }],
    ['The chip picks assistant and model; Add sends text, pictures, who and model', async (p, env) => {
      await p.locator('#who').selectOption('claude:opus');
      expect(/Claude · Opus/.test(await p.locator('#whoL').innerText()), 'chip label: ' + await p.locator('#whoL').innerText());
      await p.locator('#add').screenshot({ path: S + 'composer-model.png' });
      await p.locator('#add button[type=submit]').click(); await p.waitForTimeout(2500);
      const b = env.board(), id = Object.keys(b.tasks).find(k => /Check this screen/.test(b.tasks[k].title));
      expect(id && b.tasks[id].owner === 'claude' && b.tasks[id].fit === 'claude' && b.tasks[id].model === 'opus', 'owner/fit/model: ' + JSON.stringify(id && b.tasks[id]));
      expect(Object.values(b.notes).some(n => n.taskId === id && (n.images || []).length === 2), 'pictures not on the task');
      expect(await p.evaluate(() => localStorage.getItem('tandem.who')) === 'claude:opus', 'choice not remembered');
      expect(!(await p.locator('#add .stg .stgi').count()) && !(await p.locator('#addin').inputValue()), 'composer not cleared');
    }],
    ['Default for an assistant sends no model; Any assistant sends neither', async (p, env) => {
      await p.locator('#who').selectOption('gemini');
      await p.locator('#addin').fill('Gemini default task'); await p.locator('#add button[type=submit]').click(); await p.waitForTimeout(1500);
      await p.locator('#who').selectOption('');
      await p.locator('#addin').fill('Anyone task'); await p.locator('#add button[type=submit]').click(); await p.waitForTimeout(1500);
      const t = Object.values(env.board().tasks), g = t.find(x => x.title === 'Gemini default task'), a = t.find(x => x.title === 'Anyone task');
      expect(g && g.owner === 'gemini' && !('model' in g), 'gemini default: ' + JSON.stringify(g));
      expect(a && a.owner === 'ai' && !('model' in a) && !('fit' in a), 'any: ' + JSON.stringify(a));
    }],
  ],
};
