// Screenshots for the manual (manual/img/*.jpg), taken from the sample board in test/fixture, never real data.
// Re-take them after a visible change:  CHROME=... node test/manual-shots.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openApp, CHROME } from './run.mjs';

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'manual', 'img');
fs.mkdirSync(out, { recursive: true });
const shot = (el, name) => el.screenshot({ path: path.join(out, name + '.jpg'), type: 'jpeg', quality: 72, animations: 'disabled' });
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const made = [];
async function take(name, opts, fn) {
  const env = await openApp(browser, { width: 390, height: 760, ...opts });
  await env.page.waitForTimeout(400);
  await fn(env.page, env);
  made.push(name);
  await env.ctx.close();
}
const settle = p => p.waitForTimeout(450);

// 1. sign-in card (signed out)
await take('signin', { signedOut: true }, p => shot(p.locator('#signin'), 'signin'));
// 2. the board, first screen
await take('board', { board: 'hachi' }, p => shot(p, 'board'));
// 3. one question card
await take('question', { board: 'hachi' }, p => shot(p.locator('#asks .ask').first(), 'question'));
// 4. the assistant card (notes to the assistant)
await take('assistant', { board: 'personal' }, p => shot(p.locator('#queue'), 'assistant'));
// 5. a task opened in the sheet
await take('task', { board: 'personal' }, async p => {
  await p.locator('#groups .row').first().click(); await settle(p);
  await shot(p, 'task');
});
// 6. Decide together: a flagged question
await take('together', { board: 'hachi' }, async p => {
  await p.click('[data-flag="q-b"]'); await settle(p);
  await shot(p.locator('#asks .steer').first(), 'together');
});
// 7. Projects view
await take('projects', { board: 'hachi' }, async p => {
  await p.click('#view [data-vw="projects"]'); await settle(p);
  await shot(p.locator('#projects .proj').first(), 'projects');
});
// 8. a project's Result page
// (a clean sample result page instead of the fixture's, which carries hostile content for the security suite)
const RESULT = ['# Sample project', '', 'A small sample project: one card layout and plain words for settings.', '', '## Decisions', '',
  '| # | Decision | Layer |', '|---|---|---|', '| D1 | Compact cards | look |', '| D2 | Plain words for settings | detail |', '',
  '## Changes', '', '- Cards use one line per item', '- Settings use everyday words', '', '## Open', '', '- Name the quiet-hours setting'].join('\n');
await take('result', { board: 'hachi' }, async (p, env) => {
  await env.ctx.route(/RESULT\.md/, r => r.fulfill({ status: 200, body: RESULT }));
  await p.click('#view [data-vw="projects"]'); await settle(p);
  await p.locator('[data-res]').first().click(); await settle(p);
  await shot(p, 'result');
});
await browser.close();
for (const n of made) console.log(n.padEnd(10), Math.round(fs.statSync(path.join(out, n + '.jpg')).size / 1024) + ' KB');
