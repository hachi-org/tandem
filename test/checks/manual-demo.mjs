// The Manual's "デモを試す" button points at the Japanese demo.
const expect = (c, msg) => { if (!c) throw new Error(msg); };
export default {
  title: 'Manual: demo button',
  open: { board: 'hachi' },
  steps: [
    ['Manual has a demo button to demo-ja/', async p => {
      await p.click('.help'); await p.waitForTimeout(400);
      expect(await p.isVisible('#manDemo'), 'no demo button');
      expect(/\/demo-ja\/$/.test(await p.$eval('#manDemo', a => a.href)), 'href: ' + await p.$eval('#manDemo', a => a.href));
    }],
  ],
};
