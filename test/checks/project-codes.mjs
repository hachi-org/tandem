// Project codes (DRN1 ...): each project's short code starts the title line of its questions, board rows and project header
// (before the milestone, not as a chip); the 'two-way' chip is gone, 'one-way' reads 'Hard to undo'.
const expect = (c, msg) => { if (!c) throw new Error(msg); };
export default {
  title: 'Project codes on questions, rows and projects',
  open: { board: 'hachi' },
  fullPage: true,
  steps: [
    ['Questions of the project carry its code', async p => {
      const codes = await p.$$eval('#asks .ask .from .ctag', c => c.map(x => x.textContent));
      expect(codes.length >= 1 && codes.every(c => c === 'DEM1'), 'codes on questions: ' + codes.join(','));
      expect(!(await p.$('#asks .chip.code')), 'code still shown as a chip');
      expect(!/two-way/.test(await p.innerText('#asks')), 'two-way chip still shown');
    }],
    ['Board rows of the project carry it; a task outside any project has none', async p => {
      const rows = await p.$$eval('#groups .row', r => r.map(x => ({ t: x.querySelector('.ti').textContent, c: x.querySelector('.ti .ctag')?.textContent || '' })));
      const build = rows.find(r => /Build the card/.test(r.t));
      expect(build && build.c === 'DEM1', 'Build the card row: ' + JSON.stringify(build));
      expect(rows.filter(r => !/^(DEM1 )?\[Demo/.test(r.t) && !/Sample finished/.test(r.t)).every(r => !r.c), 'a non-project row shows a code');
    }],
    ['Projects view starts the title with the code', async p => {
      await p.click('#view [data-vw=projects]'); await p.waitForTimeout(300);
      expect(/^DEM1/.test(await p.innerText('.proj .pt')), 'no code in project header');
    }],
  ],
};
