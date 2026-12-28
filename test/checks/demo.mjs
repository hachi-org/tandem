// The demo (demo/index.html): a made-up Hachi board in memory, opened from the Manual. Nothing reaches GitHub and the
// real app's stored sign-in and settings stay as they were.
import fs from 'node:fs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
const until = async (f, msg) => { for (let i = 0; i < 40; i++) { if (await f()) return; await new Promise(r => setTimeout(r, 100)); } throw new Error(msg); };
const APP = new URL('../../', import.meta.url);
const store = p => p.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
let before = '';
export default {
  title: 'Demo (team version): made-up Hachi board, nothing saved',
  open: { board: 'hachi', file: 'demo/team/index.html' },
  steps: [
    ['The demo pages are built from today\'s app', async () => {
      const app = fs.readFileSync(new URL('index.html', APP), 'utf8');
      for (const f of ['demo/', 'demo/team/', 'demo-ja/', 'demo-ja/team/']) {
        const d = fs.readFileSync(new URL(f + 'index.html', APP), 'utf8');
        expect(d.replace(/\n<script>window\.TANDEM_DEMO=.*<\/script>/, '') === app, f + ' is older than index.html: run test/make-preview.sh');
      }
    }],
    ['Opens on the Hachi Board with the demo bar', async (p, env) => {
      before = await store(p);
      expect(await p.isVisible('#demobar') && /Demo/.test(await p.innerText('#demobar')), 'demo bar missing');
      expect(await p.isVisible('#seg [data-b="personal"]'), 'no Personal tab');
      expect(/\/demo-ja\/team\/$/.test(await p.$eval('#demoLang', a => a.href)) && (await p.innerText('#demoLang')) === '日本語', 'no link to the Japanese team demo');
      expect(/\/demo\/$/.test(await p.$eval('#demoTeam', a => a.href)) && (await p.innerText('#demoTeam')) === 'Solo', 'no link to the solo demo');
      const t = await p.innerText('#asks');
      expect(/Decide together · 1/i.test(t) && /Merge PR #251/.test(t), 'demo questions missing: ' + t.slice(0, 120));
      expect(env.reqs.length === 0, 'demo asked GitHub for files: ' + JSON.stringify(env.reqs));
    }],
    ['Approving the PR answers it in memory', async (p, env) => {
      await p.click('[data-task="q-merge"][data-opt="Merge"]');   // ~800 ms of answer animation, then the in-memory save re-renders
      await until(async () => !/Merge PR #251/.test(await p.innerText('#asks')), 'merge question still open after 4 s');
      expect(env.saves.length === 0 && env.reqs.length === 0, 'demo saved to GitHub');
    }],
    ['A task opens with the trimmed sheet', async p => {
      await p.click('.row[data-id="s5"]'); await p.waitForTimeout(400);
      expect(/Working on it/.test(await p.innerText('#sNow')), 'no Working on it chip');
      await p.click('#sClose'); await p.waitForTimeout(300);
    }],
    ['Projects by goal: a part under its project, a sample Result page', async p => {
      await p.click('#view [data-vw=projects]'); await p.waitForTimeout(400);
      const t = await p.innerText('#projects');
      expect(/Keep costs clear[\s\S]*CST1[\s\S]*ALR1[\s\S]*Notes that get used[\s\S]*Finished · 1/.test(t), 'goals: ' + t.slice(0, 200));
      await p.click('[data-pg="p-spend"]'); await p.waitForTimeout(300);
      expect(/Dash shows what every agent really costs/.test(await p.innerText('#projects')), 'project did not open');
      await p.click('[data-res="p-spend"]'); await p.waitForTimeout(400);
      expect(/What it does now/.test(await p.innerText('#rsDoc')), 'no Result page');
      await p.click('#rsX'); await p.waitForTimeout(200);
      await p.click('#view [data-vw=list]'); await p.waitForTimeout(300);
    }],
    ['The swipe card opens its deck', async p => {
      await p.click('.row[data-id="sw1"]'); await p.waitForTimeout(400);
      await p.click('#sSwipe [data-swipe]'); await p.waitForTimeout(300);
      expect(/1 \/ 10/.test(await p.innerText('#swN')), 'deck did not open');
      await p.click('#swX'); await p.waitForTimeout(200); await p.click('#sClose'); await p.waitForTimeout(300);
    }],
    ['The real app settings and sign-in are untouched', async p => {
      expect((await store(p)) === before, 'localStorage changed');
    }],
    ['View as Aki shows the teammate board', async p => {
      await p.click('#demoAs'); await p.waitForTimeout(400);
      const t = await p.innerText('#asks');
      expect(/Questions for you · 1/i.test(t) && /nightly Firestore backup/.test(t) && /Waiting on Lucas/.test(t), 'Aki view: ' + t.slice(0, 160));
      expect((await p.innerText('#demoAs')) === 'View as Lucas', 'switch back link missing');
      expect(!(await p.isVisible('#seg [data-b="personal"]')), 'Aki sees the owner\'s Personal tab');
      expect(await p.locator('#asks [data-ret]').count() === 0, 'Aki can return a question she cannot answer');
    }],
  ],
};
