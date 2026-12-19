// The owner's request on Personal: Assistant, requestedBy the owner, saved to the personal (main) repo.
const expect = (c, msg) => { if (!c) throw new Error(msg); };
export default {
  title: 'Owner request on Personal',
  open: { board: 'personal' },
  steps: [
    ['A request on Personal goes to the owner\'s assistant', async (p, env) => {
      await p.fill('#addin', 'Owner request'); await p.click('#add button[type=submit]'); await p.waitForTimeout(900);
      const t = Object.values(env.board().tasks).find(x => x.title === 'Owner request');
      expect(t && t.owner === 'ai' && t.requestedBy === 'lucasmasuno' && t.board === 'personal', JSON.stringify(t));
      expect(await p.isVisible('.row:has-text("Owner request")'), 'card not shown');
    }],
  ],
};
