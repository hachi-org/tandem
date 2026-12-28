// Screenshots for the manual (manual/img/*.jpg), taken from the Japanese sample board in test/fixture/manual-ja.json,
// never real data. Numbered blue markers are drawn on the pictures; the manual's text uses the same numbers.
// Re-take them after a visible change:  CHROME=... node test/manual-shots.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openApp, CHROME } from './run.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, '..', 'manual', 'img');
const SAMPLE = JSON.parse(fs.readFileSync(path.join(here, 'fixture', 'manual-ja.json'), 'utf8'));
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const made = [];
const settle = p => p.waitForTimeout(450);

async function take(name, opts, fn) {
  const env = await openApp(browser, { width: 390, height: 760, board: 'personal', main: SAMPLE, ...opts });
  await env.page.waitForTimeout(400);
  await fn(env.page, env);
  made.push(name);
  await env.ctx.close();
}

// Numbered markers. Each target is a CSS selector, or { text, within } for the smallest element showing exactly that text.
async function mark(p, targets) {
  await p.evaluate(targets => {
    const find = t => {
      if (typeof t === 'string') return document.querySelector(t);
      const root = document.querySelector(t.within || 'body');
      return [...root.querySelectorAll('*')].filter(e => e.textContent.trim() === t.text).pop();
    };
    // side 'left' (default): in the margin left of the target, level with its first line; 'before': left of a small control; 'after': right after its text; 'above': on its top edge; 'end': inside its right end
    targets.forEach(([t, n, side = 'left']) => {
      const e = find(t); if (!e) throw new Error('marker target not found: ' + JSON.stringify(t));
      const r = e.getBoundingClientRect(), b = document.createElement('div');
      const rg = document.createRange(); rg.selectNodeContents(e); const tr = rg.getBoundingClientRect();
      const x = side === 'end' ? r.right - 40 : side === 'above' ? r.left + 6 : side === 'after' ? tr.right + 8 : r.left - 40, y = side === 'above' ? r.top - 17 : (side === 'after' ? tr.top + tr.height / 2 : r.top + Math.min(r.height, 30) / 2) - 15;
      b.textContent = n;
      b.style.cssText = `position:absolute;z-index:99999;left:${Math.max(2, x + scrollX)}px;top:${Math.max(2, y + scrollY)}px;` +
        'width:26px;height:26px;border-radius:50%;background:#0a84ff;color:#fff;font:700 15px/26px -apple-system,system-ui,sans-serif;' +
        'text-align:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);box-sizing:content-box';
      document.body.appendChild(b);
    });
  }, targets);
}
// Screenshot an element with a margin around it, so markers on its edge stay in the picture.
async function shot(p, sel, name, pad = 24) {
  const save = { path: path.join(out, name + '.jpg'), type: 'jpeg', quality: 74, animations: 'disabled' };
  if (!sel) return p.screenshot(save);
  await p.locator(sel).first().evaluate(e => { if (getComputedStyle(e).position !== 'fixed') e.scrollIntoView({ block: 'center' }); });
  await p.waitForTimeout(150);
  const r = await p.locator(sel).first().boundingBox();
  const vw = p.viewportSize().width;
  const x = Math.max(0, r.x - pad), y = Math.max(0, r.y - pad);
  return p.screenshot({ ...save, clip: { x, y, width: Math.min(vw - x, r.width + pad * 2), height: r.height + pad * 2 } });
}

// 1. sign-in card (signed out)
await take('signin', { signedOut: true }, p => shot(p, '#signin', 'signin', 10));
// 2. the board, first screen: 1 tabs, 2 Board/Projects, 3 questions, 4 new task
await take('board', { height: 720 }, async p => {
  await mark(p, [['#seg', 1], ['#view', 2], ['#asks .ask', 3], ['#add', 4]]);
  await shot(p, null, 'board');
});
// 3. one question card: 1 question, 2 recommended option, 3 other answer, 4 flag
await take('question', {}, async p => {
  await mark(p, [['#asks .ask .q', 1], ['#asks .ask .opt.rec', 2], ['#asks .ask .other textarea', 3, 'before'], ['#asks .ask .flag', 4, 'before']]);
  await shot(p, '#asks .ask', 'question');
});
// 4. New task, open: 1 the text, 2 + picture, 3 who picks it up, 4 send
await take('newtask', { height: 700 }, async p => {
  await p.click('#addin'); await p.fill('#addin', '来週の会議の資料を作って'); await settle(p);
  await mark(p, [['#addin', 1, 'end'], ['#add [data-attach=new]', 2, 'above'], ['#whoL', 3, 'above'], ['#add button[type=submit]', 4, 'above']]);
  await shot(p, '#add', 'newtask', 34);
});
// 5. the assistant card: 1 the heading that opens the history, 2 your message (waiting), 3 the reply
await take('assistant', {}, async p => {
  await mark(p, [['#qhead b', 1, 'after'], ['#qlist li:nth-child(1) .who', 2, 'after'], ['#qlist li:nth-child(2) .who', 3, 'after']]);
  await shot(p, '#queue', 'assistant');
});
// 6. the task list, by next step: 1 Your turn, 2 Working now, 3 Up next, 4 More
await take('list', { height: 1600 }, async p => {
  await mark(p, [['#groups .gh[data-g="waiting"]', 1], ['#groups .gh[data-g="doing"]', 2], ['#groups .gh[data-g="todo"]', 3], ['#groups .gh[data-g="todo-queue"]', 4]]);
  await shot(p, '#groups', 'list');
});
// 7. a task opened in the sheet, More open: 1 Status, 2 note, 3 Who, 4 Priority
await take('task', { height: 900 }, async p => {
  await p.locator('#groups .row[data-id="t-dent"]').click(); await settle(p);
  await p.click('#sheet details.more-opts summary'); await settle(p);
  await mark(p, [[{ text: 'Status', within: '#sheet' }, 1, 'after'], [{ text: 'Note about this task', within: '#sheet' }, 2, 'after'], [{ text: 'Who', within: '#sheet' }, 3, 'after'], [{ text: 'Priority', within: '#sheet' }, 4, 'after']]);
  await shot(p, '#sheet', 'task', 0);  // the sheet is pinned to the bottom of the screen
});
// 8. Decide together: a flagged question: 1 the flag, 2 Return to owner
await take('together', {}, async p => {
  await p.click('[data-flag="q-to"]'); await settle(p);
  await mark(p, [['#asks .steer .flag', 1, 'before'], [{ text: 'Return to owner', within: '#asks .steer' }, 2]]);
  await shot(p, '#asks .steer', 'together');
});
// 9. Projects by goal: 1 the goal, 2 a project row, 3 a part of it
await take('goals', {}, async p => {
  await p.click('#view [data-vw="projects"]'); await settle(p);
  await mark(p, [['#projects .goal', 1, 'after'], ['#projects .pr[data-pg="p-rep"] .pn', 2, 'after'], ['#projects .pr[data-pg="p-mail"] .pn', 3, 'after']]);
  await shot(p, '#projects', 'goals', 14);
});
// 10. a project opened in place: 1 progress bar, 2 Result, 3 a step waiting on you, 4 a step waiting on another
await take('projects', {}, async p => {
  await p.click('#view [data-vw="projects"]'); await settle(p);
  await p.click('#projects .pr[data-pg="p-rep"]'); await settle(p);
  await mark(p, [['#projects .proj .pbar', 1], ['#projects .proj [data-res]', 2, 'above'], ['#projects .prow[data-pid="q-form"]', 3], ['#projects .prow[data-pid="t-draft"] .chip.dep', 4]]);
  await shot(p, '#projects .proj', 'projects');
});
// 11. the swipe deck: 1 how many are left, 2 Skip, 3 Undo, 4 Interesting
await take('swipe', { height: 640 }, async p => {
  await p.locator('#groups .row[data-id="sw"]').click(); await settle(p);
  await p.click('#sSwipe [data-swipe]'); await settle(p); await p.click('#swYes'); await settle(p);
  await mark(p, [['#swN', 1, 'before'], ['#swNo', 2, 'above'], ['#swUndo', 3, 'above'], ['#swYes', 4, 'above']]);
  await shot(p, null, 'swipe');
});
// 12. a project's Result page (a sample page in Japanese)
const RESULT = ['# 週次レポートを自動でまとめる', '', '毎週の作業記録から、月曜の朝に読めるレポートを作ります。', '', '## 決めたこと', '',
  '| # | 決めたこと | 層 |', '|---|---|---|', '| D1 | 箇条書き3行でまとめる | look |', '| D2 | 送り先はまず自分だけ | detail |', '',
  '## 変わったこと', '', '- 先週分の作業記録を集めた', '- 下書きの形を決めた', '', '## まだのこと', '', '- チームに共有するタイミング'].join('\n');
await take('result', { height: 640 }, async (p, env) => {
  await env.ctx.route(/RESULT\.md/, r => r.fulfill({ status: 200, body: RESULT }));
  await p.click('#view [data-vw="projects"]'); await settle(p);
  await p.click('#projects .pr[data-pg="p-rep"]'); await settle(p);
  await p.locator('[data-res]').first().click(); await settle(p);
  await shot(p, null, 'result');
});
await browser.close();
for (const n of made) console.log(n.padEnd(10), Math.round(fs.statSync(path.join(out, n + '.jpg')).size / 1024) + ' KB');
