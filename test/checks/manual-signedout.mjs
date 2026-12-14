// Signed out: the manual is reachable from the sign-in screen, and the invite link stays hidden when there is no invite.
const expect = (c, msg) => { if (!c) throw new Error(msg); };
export default {
  title: 'Manual on the sign-in screen',
  open: { signedOut: true },
  steps: [
    ['Manual button shows; no invite link without an invite', async p => {
      expect(await p.isVisible('#helpBtn'), 'manual button hidden when signed out');
      expect(!(await p.isVisible('#sInvite')), 'invite link shows without an invite');
      expect(await p.isVisible('#login'), 'sign-in button missing');
    }],
    ['Manual opens from the sign-in screen', async p => {
      await p.click('#helpBtn');
      await p.frameLocator('#manF').locator('#setup').waitFor({ timeout: 5000 });
      await p.click('#manX');
      expect(!(await p.locator('#man').evaluate(e => e.classList.contains('show'))), 'Close did not close the pane');
    }],
  ],
};
