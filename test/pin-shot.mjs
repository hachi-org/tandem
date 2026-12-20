// Redraw a live pin feedback note on the Mac: fb.js on a test copy sends where the pins are (viewport %, scrollY,
// the element under the finger), not a picture. This opens the same page at the phone's size, takes the screenshot,
// draws the numbered circles like the app's pin mode does, attaches it to the card and sets it as the note's picture,
// so `tandem pin-tasks` can crop around each pin.
// Usage: node test/pin-shot.mjs NOTE_ID [--out shot.png] [--dry-run]   (--dry-run: picture only, board untouched)
// /tandem/preview/ URLs need sign-in, so they open this checkout's preview/index.html in the test copy (run.mjs),
// reading the local test board (data/uat-board.json of the board clone); any other URL opens directly.
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const TANDEM = process.env.TANDEM_CLI || path.join(os.homedir(), 'personal-automations/tools/tandem-board/tandem');
const UAT = process.env.TANDEM_UAT || path.join(os.homedir(), '.tandem/board/data/uat-board.json');
const UA = {
  ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
};
const cli = (...a) => execFileSync(TANDEM, a, { encoding: 'utf8' });
const num = (v, lo, hi, d) => Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d;

// Where each pin lands on the picture: page coordinates, snapped to its element's centre when the page moved
// (the phone's spot no longer falls inside that element in Playwright). Returns the clip and pins in % of the clip.
export function layout(pins, boxes, vw, vh) {
  const at = pins.map((q, i) => {
    const x = q.x / 100 * vw, y = (q.scrollY || 0) + q.y / 100 * vh, b = boxes[i];
    const inside = b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
    return b && !inside ? { x: b.x + b.w / 2, y: b.y + b.h / 2, snapped: true } : { x, y, snapped: false };
  });
  const top = Math.max(0, Math.min(...pins.map(q => q.scrollY || 0), ...at.map(p => p.y - vh / 2)));
  const bottom = Math.max(top + vh, ...pins.map(q => (q.scrollY || 0) + vh), ...at.map(p => p.y + 40));   // each pin's whole screen
  return { top, height: Math.round(bottom - top), pins: pins.map((q, i) => ({ ...q, x: +(at[i].x / vw * 100).toFixed(1),
    y: +((at[i].y - top) / (bottom - top) * 100).toFixed(1), ...(at[i].snapped ? { snapped: true } : {}) })) };
}

async function main() {
  const args = process.argv.slice(2), id = args.find(a => !a.startsWith('--')), dry = args.includes('--dry-run');
  const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : path.join(os.tmpdir(), `${id}-pins.png`);
  if (!id) { console.error('usage: node test/pin-shot.mjs NOTE_ID [--out shot.png] [--dry-run]'); process.exit(2); }
  const n = JSON.parse(cli('get', `notes/${id}`) || 'null');
  if (!n || !n.live || !n.pinFeedback || !(n.pins || []).length) { console.error(`pin-shot: ${id} is not a live pin feedback note`); process.exit(2); }
  if ((n.images || []).length && !dry) { console.log(JSON.stringify({ id, images: n.images, existing: true })); return; }
  const vw = Math.round(num(n.vw, 280, 2000, 390)), vh = Math.round(num(n.vh, 400, 2000, 844)), dpr = num(n.dpr, 1, 3, 2);
  const u = new URL(n.url), mobile = n.ua === 'ios' || n.ua === 'android';
  if (!/^https?:$/.test(u.protocol)) throw new Error('pin-shot: only http(s) pages');
  const { openApp, CHROME } = await import('./run.mjs');   // loaded here, not at the top: run.mjs imports the checks, which import this file
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  try {
    let page;
    if (u.hostname === 'lucasmasuno.github.io' && /^\/tandem\/preview\/?(index\.html)?$/.test(u.pathname)) {
      const main = fs.existsSync(UAT) ? JSON.parse(fs.readFileSync(UAT, 'utf8')) : true;
      ({ page } = await openApp(browser, { file: 'preview/index.html', main, width: vw, height: vh }));
    } else {
      const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile, ...(UA[n.ua] ? { userAgent: UA[n.ua] } : {}) });
      page = await ctx.newPage(); await page.goto(u.href, { waitUntil: 'networkidle', timeout: 30000 });
    }
    await page.addStyleTag({ content: '#tandem-fb{display:none!important}' });   // our own button stays out of the picture
    const boxes = await page.evaluate(sels => sels.map(s => {
      try { const e = s && document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect();
        return r.width && r.height ? { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } : null; } catch { return null; }
    }), n.pins.map(q => q.el && q.el.sel));
    const L = layout(n.pins, boxes, vw, vh);
    const full = L.height > vh;
    if (!full) await page.evaluate(y => window.scrollTo(0, y), L.top), await page.waitForTimeout(300);
    const R = Math.max(14, Math.round(Math.min(vw, L.height) * .028));
    // circles as an overlay in page coordinates, same look as the app's canvas: black disc, white ring, white number
    await page.evaluate(([pins, top, h, vw, R]) => {
      const lay = document.createElement('div'); lay.id = 'pin-shot';
      lay.style.cssText = `position:absolute;left:0;top:${top}px;width:${vw}px;height:${h}px;z-index:2147483647;pointer-events:none`;
      for (const q of pins) {
        const d = document.createElement('div');
        d.style.cssText = `position:absolute;left:${q.x / 100 * vw - R}px;top:${q.y / 100 * h - R}px;width:${2 * R}px;height:${2 * R}px;box-sizing:border-box;border-radius:50%;background:#000;border:${Math.max(2, Math.round(R * .18))}px solid #fff;color:#fff;font:700 ${Math.round(R * 1.05)}px/1 -apple-system,system-ui,sans-serif;display:flex;align-items:center;justify-content:center`;
        d.textContent = q.n; lay.appendChild(d);
      }
      document.body.appendChild(lay);
    }, [L.pins, L.top, L.height, vw, R]);
    await page.screenshot(full ? { path: out, fullPage: true, clip: { x: 0, y: L.top, width: vw, height: L.height } } : { path: out });
    const moved = L.pins.filter(q => q.snapped).length;
    if (dry) { console.log(JSON.stringify({ id, out, pins: L.pins, moved })); return; }
    const ja = n.board === 'hachi';
    cli('attach', n.taskId, out, '--caption', ja ? `ピンの画面（Mac で再描画${moved ? `、${moved} 件は要素の位置へ移動` : ''}）` : `Pinned screen, redrawn on the Mac${moved ? ` (${moved} moved to their element)` : ''}`);
    const t = JSON.parse(cli('get', `tasks/${n.taskId}`));
    const img = (t.visuals || []).map(v => v.path).reverse().find(p => p.endsWith('/' + path.basename(out)));
    if (!img) throw new Error('pin-shot: attached picture not found on the card');
    cli('update-note', id, `images=${JSON.stringify([img])}`, `pins=${JSON.stringify(L.pins.map(({ snapped, ...q }) => q))}`, `phonePins=${JSON.stringify(n.pins)}`);
    console.log(JSON.stringify({ id, images: [img], moved }));
  } finally { await browser.close(); }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e.message); process.exit(1); });
