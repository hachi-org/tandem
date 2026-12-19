// New task composer in the style of Claude's input: pictures on top, text, then + / assistant chip / mic / send.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const S = new URL('../../shots/', import.meta.url).pathname;
const all = JSON.parse(fs.readFileSync(new URL('../fixture/board.json', import.meta.url)));
all.meta = { ...(all.meta || {}), capacityBy: { lucasmasuno: { at: 1, claude: { left: 80 }, gemini: { left: 90 } }, 'blau-catsup': { at: 1, codex: { left: 50 } } } };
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
    ['Empty composer: one row of controls, send dimmed, nothing covered', async p => {
      await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(300);
      for (const s of ['#add textarea#addin', '#add [data-attach=new]', '#add #whoL', '#add button[type=submit]'])
        expect(await p.locator(s).isVisible(), 'missing ' + s);
      expect(await p.locator('#who option').count() === 3, 'options: ' + await p.locator('#who option').count());
      expect(!(await p.locator('#add').evaluate(e => e.classList.contains('ready'))), 'send lit when empty');
      await p.locator('#add').screenshot({ path: S + 'composer-empty.png' });
      await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(300);
      const els = await p.locator('.wrap > *:visible').all(); const last = await els[els.length - 1].boundingBox(), bar = await p.locator('#add').boundingBox();
      expect(last.y + last.height <= bar.y - 4, `content ends ${last.y + last.height}, bar at ${bar.y}`);
      await p.screenshot({ path: S + 'composer-page.png' });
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
    ['The chip picks the assistant; Add sends text, pictures and who', async (p, env) => {
      await p.locator('#who').selectOption('claude');
      expect(/Claude/.test(await p.locator('#whoL').innerText()), 'chip label');
      await p.locator('#add button[type=submit]').click(); await p.waitForTimeout(2500);
      const b = env.board(), id = Object.keys(b.tasks).find(k => /Check this screen/.test(b.tasks[k].title));
      expect(id && b.tasks[id].owner === 'claude' && b.tasks[id].fit === 'claude', 'owner/fit: ' + JSON.stringify(id && b.tasks[id]));
      expect(Object.values(b.notes).some(n => n.taskId === id && (n.images || []).length === 2), 'pictures not on the task');
      expect(await p.evaluate(() => localStorage.getItem('tandem.who')) === 'claude', 'choice not remembered');
      expect(!(await p.locator('#add .stg .stgi').count()) && !(await p.locator('#addin').inputValue()), 'composer not cleared');
    }],
  ],
};
