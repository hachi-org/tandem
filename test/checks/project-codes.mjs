// Project codes (DRN1 ...): each project's short code shows on its questions, its board rows and its project header.
const expect = (c, msg) => { if (!c) throw new Error(msg); };
export default {
  title: 'Project codes on questions, rows and projects',
  open: { board: 'hachi' },
  fullPage: true,
  steps: [
    ['Questions of the project carry its code', async p => {
      const codes = await p.$$eval('#asks .ask .chip.code', c => c.map(x => x.textContent));
      expect(codes.length >= 1 && codes.every(c => c === 'DEM1'), 'codes on questions: ' + codes.join(','));
    }],
    ['Board rows of the project carry it; a task outside any project has none', async p => {
      const rows = await p.$$eval('#groups .row', r => r.map(x => ({ t: x.querySelector('.ti').textContent, c: x.querySelector('.chip.code')?.textContent || '' })));
      const build = rows.find(r => /Build the card/.test(r.t));
      expect(build && build.c === 'DEM1', 'Build the card row: ' + JSON.stringify(build));
      expect(rows.filter(r => !/^\[Demo/.test(r.t) && !/Sample finished/.test(r.t)).every(r => !r.c), 'a non-project row shows a code');
    }],
    ['Projects view shows the code next to the title', async p => {
      await p.click('#view [data-vw=projects]'); await p.waitForTimeout(300);
      expect(/DEM1/.test(await p.innerText('.proj .pt')), 'no code in project header');
    }],
  ],
};
