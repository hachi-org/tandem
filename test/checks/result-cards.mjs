// RSP1 M4.4: the result page shows each section as a frosted card and pictures at full width (red circles readable).
// It opens the real ADR1, HDT1 and NOT2 result pages from the local Hachi board clone; their pictures come from the same clone.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const HB = path.join(os.homedir(), '.tandem/hachi');
const PAGES = [['adr1', 'adr1'], ['hdt1', 'dash-refresh'], ['not2', 'note-revamp']];
const shot = (p, n) => p.screenshot({ path: new URL(`../out/result-cards/shot-${n}.png`, import.meta.url).pathname });
async function open(p, slug) {
  const md = fs.readFileSync(path.join(HB, 'projects', slug, 'RESULT.md'), 'utf8');
  await p.context().route(/\/contents\/(projects\/[^/]+\/RESULT\.md|visuals\/.+)(\?|$)/, r => {
    const f = decodeURIComponent(new URL(r.request().url()).pathname.split('/contents/')[1]);
    if (/RESULT\.md$/.test(f)) return r.fulfill({ status: 200, contentType: 'text/plain', body: md });
    const local = path.join(HB, f);
    return fs.existsSync(local) ? r.fulfill({ status: 200, body: fs.readFileSync(local) }) : r.fulfill({ status: 404, body: '' });
  });
  await p.click('#view [data-vw=projects]'); await p.waitForTimeout(300);
  await p.click('[data-res="p-demo"]'); await p.waitForSelector('#rsDoc .rc', { timeout: 4000 }); await p.waitForTimeout(800);
}
export default {
  title: 'Result page: frosted section cards, full-width pictures',
  open: { board: 'hachi' },
  steps: PAGES.map(([code, slug]) => [`${code.toUpperCase()}: sections are cards, pictures fill the width`, async p => {
    await open(p, slug);
    const st = await p.$eval('#rsDoc', d => ({
      cards: d.querySelectorAll(':scope > section.rc').length, h2: d.querySelectorAll('h2').length,
      loose: d.querySelectorAll('h2:not(section.rc > h2)').length,
      pics: [...d.querySelectorAll('.vis img')].map(i => i.getBoundingClientRect().width),
      over: d.closest('.doc').scrollWidth > d.closest('.doc').clientWidth + 1,
    }));
    expect(st.cards >= 3 && st.loose === 0, `sections not carded: ${JSON.stringify(st)}`);
    expect(!st.over, 'the page scrolls sideways');
    expect(st.pics.every(w => w === 0 || w >= 300), `a picture is a small thumbnail: ${st.pics}`);
    await shot(p, `${code}-top`);
    const first = p.locator('#rsDoc .vis img[src]').first();
    if (await first.count()) { await first.evaluate(e => e.scrollIntoView({ block: 'start' })); await p.waitForTimeout(300); await shot(p, `${code}-picture`); }
    await p.$eval('#rsDoc', d => d.closest('.doc').scrollTo(0, 1e6)); await p.waitForTimeout(300);
    await shot(p, `${code}-bottom`);
    await p.click('#rsX');
  }]),
};
