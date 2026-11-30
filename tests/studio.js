/* Studio tests: per-pixel effects on synthetic images, region geometry, finger-frame detection from
   two hands, pinch-draw capture, snapshot/record.   Usage: node tests/studio.js */
require('./harness').boot(`
const mkim = (w, h, f) => { const d = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { const c = f(i % w, (i / w) | 0); d[i*4] = c[0]; d[i*4+1] = c[1]; d[i*4+2] = c[2]; d[i*4+3] = 255; } return { data: d }; };
let a = mkim(8, 8, (x, y) => [x * 30, y * 30, 100]); const orig = [...a.data];
stInvert(a); assert.strictEqual(a.data[0], 255 - orig[0]); stInvert(a); assert.deepStrictEqual([...a.data], orig);
let dk = mkim(4, 4, () => [0, 0, 0]); stThermal(dk); assert(dk.data[2] > dk.data[0] && dk.data[0] < 40);
let br = mkim(4, 4, () => [255, 255, 255]); stThermal(br); assert(br.data[0] > 200 && br.data[1] > 200);
let ed = mkim(16, 16, (x) => x < 8 ? [0, 0, 0] : [255, 255, 255]); stEdges(ed, 16, 16, 70);
assert(ed.data[(8*16+8)*4+1] > ed.data[(8*16+3)*4+1] + 100);
let g = mkim(32, 16, (x) => [x * 8, 0, 255 - x * 8]); const g0 = [...g.data]; stGlitch(g, 32, 16, 70);
assert.strictEqual(g.data.length, g0.length); assert.notDeepStrictEqual([...g.data], g0);
let tn = mkim(4, 4, () => [200, 200, 200]); stTint(tn); assert(tn.data[0] === 0 && tn.data[1] > tn.data[2]);
assert.deepStrictEqual(stBBox([[10, 20], [50, 60], [30, 5]]), [10, 5, 40, 55]);
const hand = (cx, cy) => { const h = Array.from({ length: 21 }, () => ({ x: cx, y: cy })); h[4] = { x: cx - .05, y: cy }; h[8] = { x: cx + .05, y: cy - .1 }; return h; };
vid.readyState = 4; useCam = true; setMode('studio'); STU.mode = 'frame';
HAND = [hand(.3, .6), hand(.7, .6)];
let t = 1000; const run = (n) => { for (let i = 0; i < n; i++) { t += 40; frames.splice(0).forEach((f) => f(t)); } };
run(12);
assert(STU.box && STU.box[2] > 150 && STU.box[3] > 20, 'finger frame box not detected');
for (const s of ['rect', 'ell', 'dia']) { STU.shape = s; run(2); }
HAND = []; run(20); assert.strictEqual(STU.box, null, 'box should clear after hands leave');
STU.mode = 'draw'; stClear();
const pinchHand = (x, y, open) => { const h = Array.from({ length: 21 }, () => ({ x, y })); h[0] = { x, y: y + .3 }; h[9] = { x, y }; h[4] = { x: x + (open ? .15 : .005), y: y + .01 }; h[8] = { x, y }; return h; };
for (let i = 0; i < 14; i++) { HAND = [pinchHand(.3 + i * .03, .4, false)]; run(1); }
assert(STU.pinch && STU.poly.length > 8, 'pinch drawing did not capture points');
HAND = [pinchHand(.7, .4, true)]; run(1); assert(!STU.pinch && STU.done, 'releasing the pinch should close the shape');
run(3); assert(sx.calls.some((c) => c[0] === 'clip'), 'shape should clip the effect');
// every effect draws something inside the region
for (const f of stFX) { STU.fx = f; sx.calls.length = 0; run(2); assert(sx.calls.length > 5, 'effect ' + f + ' drew nothing'); }
// capture
capSnap(); capRec(); assert(STU.rec); capRec(); assert.strictEqual(STU.rec, null);
`);
console.log('studio tests passed');
