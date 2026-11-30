/* Air-paint tests: stroke capture, release, undo/clear, rainbow, hand and mouse input.   Usage: node tests/paint.js */
require('./harness').boot(`
let t = 1000; const run = (n) => { for (let i = 0; i < n; i++) { t += 40; frames.splice(0).forEach((f) => f(t)); } };
pPoint([10, 10], true); pPoint([30, 30], true); pPoint([31, 30], true); pPoint([60, 70], true);
assert.strictEqual(PNT.cur.pts.length, 3, 'points closer than 3 px are skipped');
pPoint(null, false); assert.strictEqual(PNT.strokes.length, 1); assert.strictEqual(PNT.cur, null);
pPoint([5, 5], true); pPoint(null, false); assert.strictEqual(PNT.strokes.length, 1, 'a one-point stroke is discarded');
pUndo(); assert.strictEqual(PNT.strokes.length, 0); pUndo(); assert.strictEqual(PNT.strokes.length, 0);
PNT.rb = true; pPoint([0, 0], true); pPoint([20, 0], true); pPoint(null, false); assert.strictEqual(PNT.strokes[0].rb, true);
PNT.strokes.push({ pts: [[1, 1], [9, 9]], c: '#fff', w: 4, rb: false, h: 0 }); pClear(); assert.strictEqual(PNT.strokes.length, 0);
// frame loop with the mouse (no camera)
PNT.rb = false; setMode('paint'); PNT.m = { p: [100, 100], down: true }; run(1); PNT.m = { p: [140, 120], down: true }; run(1); PNT.m = { p: [180, 160], down: true }; run(1);
assert(PNT.cur && PNT.cur.pts.length === 3, 'mouse drawing'); PNT.m = { p: [180, 160], down: false }; run(1); assert.strictEqual(PNT.strokes.length, 1);
sx.calls.length = 0; run(1); assert(sx.calls.some((c) => c[0] === 'stroke'), 'strokes are drawn every frame');
// frame loop with a pinching hand
vid.readyState = 4; useCam = true; PNT.m = null; pClear();
const hand = (x, y, pinch) => { const h = Array.from({ length: 21 }, () => ({ x, y })); h[0] = { x, y: y + .3 }; h[9] = { x, y }; h[4] = { x: x + (pinch ? .005 : .15), y: y + .01 }; h[8] = { x, y }; return h; };
for (let i = 0; i < 8; i++) { HAND = [hand(.3 + i * .04, .4, true)]; run(1); } HAND = [hand(.7, .4, false)]; run(1);
assert.strictEqual(PNT.strokes.length, 1); assert(PNT.strokes[0].pts.length >= 6, 'hand stroke captured');
`);
console.log('paint tests passed');
