/* Gesture recognition tests on synthetic hands.   Usage: node tests/gestures.js */
require('./harness').boot(`
// Build a hand: wrist at (.5,.8), palm up the image, fingers extended or curled, thumb tip placed freely.
const mk = (ext, thumbTip) => {
  const h = Array.from({ length: 21 }, () => ({ x: .5, y: .5 }));
  h[0] = { x: .5, y: .8 }; [5, 9, 13, 17].forEach((i, k) => { h[i] = { x: .44 + k * .04, y: .6 }; });
  [[8, 6, 5], [12, 10, 9], [16, 14, 13], [20, 18, 17]].forEach(([tip, pip, mcp], k) => {
    const x = .44 + k * .04; h[pip] = { x, y: .52 };
    h[tip] = ext[k] ? { x, y: .36 } : { x, y: .62 };       // extended: far above; curled: back near the palm
  });
  h[4] = thumbTip; return h; };
const far = { x: .7, y: .6 };
assert.strictEqual(gesture(mk([1, 1, 1, 1], far)).name, 'open');
assert.strictEqual(gesture(mk([0, 0, 0, 0], far)).name, 'fist');
assert.strictEqual(gesture(mk([1, 0, 0, 0], far)).name, 'point');
assert.strictEqual(gesture(mk([1, 1, 0, 0], far)).name, 'peace');
const pinchTip = { x: .44, y: .38 };                        // thumb tip right on the index tip
assert.strictEqual(gesture(mk([1, 0, 0, 0], pinchTip)).name, 'pinch');
assert.strictEqual(gesture(mk([1, 1, 1, 1], pinchTip)).name, 'pinch');   // pinch wins over open
const g = gesture(mk([1, 0, 0, 0], far));
assert(Math.abs(g.sx - .56) < 1e-9 && Math.abs(g.sy - .36) < 1e-9, 'pointer should be the mirrored index tip');
assert(g.palm.length === 2 && g.size > 0);
`);
console.log('gesture tests passed');
