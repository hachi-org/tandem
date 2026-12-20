// test/pin-shot.mjs placement: where each pin from a live page lands on the Mac's redrawn picture.
import { layout } from '../pin-shot.mjs';
const expect = (c, msg) => { if (!c) throw new Error(msg); };
export default {
  title: 'Mac redraw of live pins: placement on the picture',
  steps: [
    ['Pins on one screen keep their spot', async () => {
      const L = layout([{ n: 1, x: 30, y: 20, scrollY: 0 }, { n: 2, x: 50, y: 90, scrollY: 0 }], [null, null], 390, 844);
      expect(L.top === 0 && L.height === 844, 'clip: ' + JSON.stringify(L));
      expect(L.pins[0].x === 30 && L.pins[0].y === 20 && L.pins[1].y === 90 && !L.pins.some(q => q.snapped), 'pins: ' + JSON.stringify(L.pins));
    }],
    ['A pin whose element moved snaps to its centre', async () => {
      const L = layout([{ n: 1, x: 50, y: 10, scrollY: 0 }], [{ x: 0, y: 700, w: 390, h: 100 }], 390, 844);
      expect(L.pins[0].snapped && L.pins[0].x === 50 && Math.abs(L.pins[0].y - 750 / 844 * 100) < 0.2, 'pin: ' + JSON.stringify(L.pins[0]));
      const K = layout([{ n: 1, x: 50, y: 10, scrollY: 0 }], [{ x: 0, y: 50, w: 390, h: 100 }], 390, 844);
      expect(!K.pins[0].snapped && K.pins[0].y === 10, 'spot inside its element moved anyway');
    }],
    ['Pins dropped at different scroll positions share one taller picture', async () => {
      const L = layout([{ n: 1, x: 10, y: 10, scrollY: 0 }, { n: 2, x: 10, y: 50, scrollY: 1200 }], [null, null], 390, 844);
      expect(L.top === 0 && L.height === 2044, 'clip: ' + JSON.stringify({ top: L.top, height: L.height }));
      expect(Math.abs(L.pins[1].y - (1200 + 422) / 2044 * 100) < 0.2, 'pin 2: ' + JSON.stringify(L.pins[1]));
    }],
  ],
};
