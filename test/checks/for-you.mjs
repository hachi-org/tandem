// The Hachi Board with two people (meta.people): the owner sees every question; no For you or Steering tabs.
// Owner lucasmasuno decides business/ui/ux; blau-catsup decides architecture/system.
import forYouBoard from '../for-you-board.mjs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
export default {
  title: 'Board: owner with two people',
  open: { board: 'hachi', main: forYouBoard() },
  steps: [
    ['Hachi opens on Board, two tabs only', async p => {
      const tabs = await p.$$eval('#view button:not([hidden])', b => b.map(x => x.textContent.trim()));
      expect(tabs.join(',') === 'Board,Projects', 'tabs: ' + tabs.join(','));
      expect(await p.locator('#view [data-vw=list].on').isVisible(), 'Board is not the open tab');
      expect(await p.locator('#groups').isVisible(), 'lanes not showing');
    }],
    ["Owner sees their own question; the teammate's is folded under Waiting on, like on the teammate's side", async p => {
      const t = await p.innerText('#asks');
      expect(/Which layout/.test(t), 'own question missing: ' + t.slice(0, 200));
      expect(/Questions for you · 1/i.test(t) && /Waiting on Blau/i.test(t), 'not mirrored: ' + t.slice(0, 200));
    }],
  ],
};
