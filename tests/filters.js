/* Face-filter tests: anchor geometry from synthetic landmarks, mouth-open measure, head roll, smoothing,
   drawing for every filter (recorded canvas calls).   Usage: node tests/filters.js */
require('./harness').boot(`
(() => {
const face = (o = {}) => { const L = Array.from({ length: 478 }, () => ({ x: .5, y: .5 }));
  Object.assign(L, { 10: { x: .5, y: .28 }, 152: { x: .5, y: .74 }, 33: { x: .6, y: .46 }, 263: { x: .4, y: .46 }, 1: { x: .5, y: .56 }, 13: { x: .5, y: .64 }, 14: { x: .5, y: .645 },
   61: { x: .44, y: .66 }, 291: { x: .56, y: .66 }, 234: { x: .33, y: .52 }, 454: { x: .67, y: .52 }, 468: { x: .57, y: .46 }, 473: { x: .43, y: .46 } }, o); return L; };
assert.strictEqual(fAnchors(null), null); assert.strictEqual(fAnchors([{ x: 0, y: 0 }]), null);
const A = fAnchors(face());
assert(A.a[0] < A.b[0], 'a must be the canvas-left eye');
assert(Math.abs(A.io - .2 * SW) < 1e-6, 'inter-eye distance');
assert(Math.abs(A.H - .46 * SH) < 1e-6, 'face height');
assert(Math.abs(A.w - .34 * SW) < 1e-6, 'face width');
assert(Math.abs(A.roll) < 1e-9, 'level head has zero roll');
assert(A.mo < .05, 'closed mouth');
const open = fAnchors(face({ 14: { x: .5, y: .72 } })); assert(open.mo > .9, 'wide open mouth reads as open: ' + open.mo);
// head roll: raising the canvas-right eye (landmark 263 mirrors to the right) tilts the head anticlockwise -> negative roll;
// raising the canvas-left eye (landmark 33) tilts it clockwise -> positive roll (canvas rotate() is clockwise-positive)
const tiltL = fAnchors(face({ 263: { x: .4, y: .40 } })); assert(tiltL.roll < -.1, 'anticlockwise roll: ' + tiltL.roll);
const tiltR = fAnchors(face({ 33: { x: .6, y: .40 } })); assert(tiltR.roll > .1, 'clockwise roll: ' + tiltR.roll);
// landmark order does not matter
const swapped = fAnchors(face({ 33: { x: .4, y: .46 }, 263: { x: .6, y: .46 } })); assert(swapped.a[0] < swapped.b[0]);
// smoothing converges to the target and keeps the structure
const B = fAnchors(face({ 10: { x: .5, y: .2 } })); let S = A; for (let i = 0; i < 80; i++) S = fLerp(S, B, .3);
assert(Math.abs(S.top[1] - B.top[1]) < 1e-3 && Array.isArray(S.eye) && typeof S.roll === 'number');
// every filter draws with a face; without one only the snow overlay still draws (hearts need a head to come from)
for (const id of [...FLTS, 'none']) { for (const an of [A, null]) { sx.calls.length = 0; FLT.fx[id](sx, an, 2000, .033); if (id !== 'none' && (an || id === 'winter')) assert(sx.calls.length > 5, id + ' drew nothing'); } }
// dog tongue only when the mouth is open
sx.calls.length = 0; FLT.fx.dog(sx, A, 2000, .03); const closedCalls = sx.calls.length; sx.calls.length = 0; FLT.fx.dog(sx, open, 2000, .03);
assert(sx.calls.length > closedCalls, 'tongue should add drawing when the mouth opens');
// frame loop: with a fresh face it tracks, with a stale one it shows the hint
vid.readyState = 4; useCam = true; setMode('filters'); FLT.id = 'cat'; FACE = face(); FACEt = 1e12;
let t = 1000; for (let i = 0; i < 6; i++) { t += 40; frames.splice(0).forEach((f) => f(t)); } assert(FLT.A, 'anchors should be set while a face is tracked');
FACE = null; FACEt = 0; for (let i = 0; i < 30; i++) { t += 40; frames.splice(0).forEach((f) => f(t)); } assert.strictEqual(FLT.A, null, 'anchors clear after the face is lost');

})();
`);
console.log('filter tests passed');
