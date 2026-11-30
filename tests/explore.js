/* Explore tests (logic only - no WebGL): camera/ray maths, terrain, picking, pick up / move / put down,
   pad scoring, pan, orbit, zoom, walk, mouse input.   Usage: node tests/explore.js */
require('./harness').boot(`
(() => {
setMode('explore');                                         // builds the scene with the stand-in three.js
const near = (a, b, e, m) => assert(Math.abs(a - b) <= e, (m || '') + ' expected ' + b + ' got ' + a);
const obj = (type, x, z, r) => ({ g: { position: { set() {} }, scale: { set() {} }, rotation: {} }, type, r, x, z, y: exH(x, z) + r, vy: 0, state: 'rest', ph: 0, home: [x, z] });
const reset = () => { EX.objs.length = 0; EX.hold = null; EX.hover = null; EX.down = false; EX.pan = null; EX.zoom = null; EX.orbit = null; EX.ptr = null; EX.cur = null; EX.m = null;
  EX.yaw = .7; EX.pitch = .75; EX.dist = 26; EX.tx = 0; EX.tz = 0; EX.score = 0; EX.msg = ''; };
let T = 0; const step = (I, n = 1) => { for (let i = 0; i < n; i++) { exInput(I, .033); exStep(.033, T += 33); } };
const hands = (hs, n = 1) => { for (let i = 0; i < n; i++) { exInput(exFromHands(hs, .033), .033); exStep(.033, T += 33); } };
// raw landmarks for a hand whose pinch point (or index tip) is at screen position (nx, ny)
const pinchAt = (nx, ny) => { const x = 1 - nx, h = Array.from({ length: 21 }, () => ({ x, y: ny })); h[0] = { x, y: ny + .3 }; h[9] = { x, y: ny }; h[4] = { x: x + .002, y: ny }; h[8] = { x: x - .002, y: ny }; return h; };
const pointAt = (nx, ny) => { const x = 1 - nx, h = Array.from({ length: 21 }, () => ({ x, y: ny })); h[0] = { x, y: ny + .3 }; h[9] = { x, y: ny + .1 }; h[4] = { x: x + .25, y: ny + .15 }; h[8] = { x, y: ny }; return h; };

// ----- terrain -----
reset(); near(exH(0, 0), 0, 1e-12, 'pad centre'); near(exH(2, 1), 0, 1e-12, 'pad is flat');
let lo = 9, hi = -9; for (let x = -18; x <= 18; x += .5) for (let z = -18; z <= 18; z += .5) { const h = exH(x, z); lo = Math.min(lo, h); hi = Math.max(hi, h); }
assert(lo >= 0 && hi < 1.9 && hi > .5, 'terrain range ' + lo + ' to ' + hi);
// ----- camera maths -----
const c = exRay(.5, .5), g0 = exPlane(c, 0); near(g0[0], 0, 1e-9, 'centre ray hits target x'); near(g0[2], 0, 1e-9, 'centre ray hits target z');
const p = [3, 1, -2], n = exProject(p), r = exRay(n[0], n[1]), v = [p[0] - r.o[0], p[1] - r.o[1], p[2] - r.o[2]], tt = v[0] * r.d[0] + v[1] * r.d[1] + v[2] * r.d[2];
near(Math.hypot(v[0] - tt * r.d[0], v[1] - tt * r.d[1], v[2] - tt * r.d[2]), 0, 1e-9, 'project and ray round trip');
const right = exRay(.9, .5), gr = exPlane(right, 0), basis = exBasis(); assert((gr[0] - EX.tx) * basis.r[0] + (gr[2] - EX.tz) * basis.r[2] > 0, 'right of screen is right of the view');
assert.strictEqual(exPlane({ o: [0, 1, 0], d: [1, 0, 0] }, 0), null); assert.strictEqual(exPlane({ o: [0, 1, 0], d: [0, 1, 0] }, 0), null, 'rays pointing away');
// ----- picking -----
reset(); const A = obj('crate', 2, 1, .45); EX.objs.push(A);
let np = exProject([A.x, A.y, A.z]); assert.strictEqual(exPick(exRay(np[0], np[1])), A);
assert.strictEqual(exPick(exRay(.05, .05)), null); EX.hold = A; assert.strictEqual(exPick(exRay(np[0], np[1])), null, 'held objects are not picked'); EX.hold = null;
// ----- pick up, move, put down (hand input) -----
reset(); const B = obj('ball', 3, -2, .5); EX.objs.push(B); np = exProject([B.x, B.y, B.z]);
hands([pointAt(np[0], np[1])], 12); assert.strictEqual(EX.hover, B, 'hovering with a pointing hand'); assert.strictEqual(EX.hold, null);
hands([pinchAt(np[0], np[1])], 3); assert.strictEqual(EX.hold, B, 'pinch grabs'); assert.strictEqual(B.state, 'held'); assert.strictEqual(EX.g, 'pinch');
hands([pinchAt(np[0] - .1, np[1] - .05)], 25); const want = exPlane(exRay(np[0] - .1, np[1] - .05), 3);
near(EX.hx, want[0], .05, 'hold target x'); near(EX.hz, want[2], .05, 'hold target z'); near(B.x, EX.hx, .1, 'object follows hand x'); near(B.z, EX.hz, .1, 'object follows hand z'); near(B.y, 3, .15, 'object is lifted');
hands([pointAt(np[0] - .1, np[1] - .05)], 1); assert.strictEqual(B.state, 'fall', 'releasing the pinch drops it'); assert.strictEqual(EX.hold, null);
hands([pointAt(np[0] - .1, np[1] - .05)], 150); assert.strictEqual(B.state, 'rest'); near(B.y, exH(B.x, B.z) + B.r, 1e-9, 'rests on the ground'); assert(B.y < 3);
// ----- pad scoring -----
reset(); const cr = []; for (let i = 0; i < 5; i++) { const o = obj('crystal', 8 + i, 8, .75); cr.push(o); EX.objs.push(o); }
for (let i = 0; i < 4; i++) { cr[i].x = .4 * i - .6; cr[i].z = .3; cr[i].y = 3; cr[i].state = 'fall'; } step(null, 0); for (let i = 0; i < 120; i++) exStep(.033, T += 33);
assert.strictEqual(EX.score, 4); assert.strictEqual(EX.msg, '');
cr[4].x = 0; cr[4].z = -1; cr[4].y = 3; cr[4].state = 'fall'; for (let i = 0; i < 120; i++) exStep(.033, T += 33);
assert.strictEqual(EX.score, 5); assert.strictEqual(EX.msg, 'All crystals collected!'); assert(EX.burst, 'celebration burst');
cr[0].x = 9; cr[0].state = 'fall'; cr[0].y = 3; for (let i = 0; i < 120; i++) exStep(.033, T += 33); assert.strictEqual(EX.score, 4); assert.strictEqual(EX.msg, '', 'message clears when a crystal leaves');
exResetObjs(); near(EX.objs[0].x, EX.objs[0].home[0], 1e-9); assert(EX.objs.every((o) => o.state === 'rest'));
// objects cannot leave the island
reset(); const E = obj('ball', 0, 0, .5); E.x = 40; E.z = -40; E.y = 5; E.state = 'fall'; EX.objs.push(E); for (let i = 0; i < 150; i++) exStep(.033, T += 33); assert(Math.abs(E.x) <= 17 && Math.abs(E.z) <= 17, 'clamped to the island');
// ----- pan: the ground point under the pointer stays under the pointer -----
reset(); hands([pinchAt(.5, .5)], 1); assert(EX.pan, 'pinch on empty ground starts a pan'); const g1 = EX.pan;
hands([pinchAt(.62, .55)], 80); const gp = exPlane(exRay(EX.ptr[0], EX.ptr[1]), 0);
near(gp[0], g1.x, .05, 'pan x'); near(gp[2], g1.z, .05, 'pan z'); assert(Math.hypot(EX.tx, EX.tz) > .5, 'view moved'); hands([pointAt(.5, .5)], 1); assert.strictEqual(EX.pan, null);
// ----- zoom with two pinching hands -----
reset(); const two = (a, b) => [pinchAt(a, .5), pinchAt(b, .5)];
hands(two(.3, .7), 1); assert.strictEqual(EX.g, 'two-hand pinch'); near(EX.dist, 26, 1e-9); hands(two(.2, .8), 1); near(EX.dist, 26 / 1.5, .01, 'spread zooms in');
hands(two(.35, .65), 1); near(EX.dist, 26 * (.4 / .3), .01, 'closing zooms out'); hands(two(.45, .55), 1); near(EX.dist, 45, 1e-9, 'zoom out is clamped to 45'); hands(two(.0, 1), 1); assert(EX.dist >= 5 && EX.dist < 12, 'wide spread zooms in');
hands([pointAt(.5, .5)], 1); assert.strictEqual(EX.zoom, null);
// ----- orbit with a fist, walk with a peace sign -----
const hand = (ext, thumb) => { const h = Array.from({ length: 21 }, () => ({ x: .5, y: .5 })); h[0] = { x: .5, y: .8 }; [5, 9, 13, 17].forEach((i, k) => { h[i] = { x: .44 + k * .04, y: .6 }; });
  [[8, 6], [12, 10], [16, 14], [20, 18]].forEach(([tip, pip], k) => { const x = .44 + k * .04; h[pip] = { x, y: .52 }; h[tip] = ext[k] ? { x, y: .36 } : { x, y: .62 }; }); h[4] = thumb || { x: .7, y: .6 }; return h; };
const shift = (h, dx, dy) => h.map((q) => ({ x: q.x + dx, y: q.y + dy }));
reset(); const fist = hand([0, 0, 0, 0]); hands([fist], 1); assert.strictEqual(EX.g, 'fist'); const y0 = EX.yaw, p0 = EX.pitch;
hands([shift(fist, -.1, 0)], 1); near(EX.yaw, y0 - .1 * GA * 3, 1e-9, 'moving a fist right turns the view'); hands([shift(fist, -.1, .08)], 1); near(EX.pitch, p0 + .08 * 2.5, 1e-9, 'moving a fist down tilts the view');
for (let i = 0; i < 100; i++) hands([shift(fist, -.1, 3)], 1); assert(EX.pitch <= 1.35 && EX.pitch >= .2, 'pitch limits');
reset(); const peace = hand([1, 1, 0, 0]); hands([peace], 1); assert.strictEqual(EX.g, 'peace'); EX.tx = EX.tz = 0; const f = exFwd(); for (let i = 0; i < 30; i++) hands([peace], 1);
near(EX.tx * f[0] + EX.tz * f[1], 6 * .033 * 30 + 6 * .033 * 0, .3, 'walks forward ~6 m/s'); near(Math.hypot(EX.tx, EX.tz), EX.tx * f[0] + EX.tz * f[1], .01, 'walks straight');
for (let i = 0; i < 400; i++) hands([peace], 1); assert(Math.abs(EX.tx) <= 17 && Math.abs(EX.tz) <= 17, 'cannot walk off the island');
// the pointer follows the non-fist hand when one hand makes a fist
reset(); const fist2 = hand([0, 0, 0, 0]), pt = shift(hand([1, 0, 0, 0]), .16, -.06); assert.strictEqual(gesture(pt).name, 'point'); hands([fist2, pt], 15); near(EX.ptr[0], .4, .02, 'pointer ignores the fist hand'); near(EX.ptr[1], .3, .02);
// ----- mouse input -----
reset(); const M = obj('crate', -2, 3, .45); EX.objs.push(M); np = exProject([M.x, M.y, M.z]);
EX.m = { x: np[0], y: np[1], down: false, b: 0 }; step(exFromMouse(), 1); assert.strictEqual(EX.hover, M); EX.m.down = true; step(exFromMouse(), 1); assert.strictEqual(EX.hold, M); EX.m.down = false; step(exFromMouse(), 1); assert.strictEqual(EX.hold, null);
const yw = EX.yaw; EX.m = { x: .5, y: .5, down: true, b: 2 }; step(exFromMouse(), 1); EX.m.x = .6; step(exFromMouse(), 1); near(EX.yaw, yw - .1 * GA * 3, 1e-9, 'right-drag orbits');
EX.m = null; step(exFromMouse(), 1); assert.strictEqual(EX.g, 'none'); assert.strictEqual(EX.cur, null);
// ----- hands vanish while holding: the object is put down, not stuck -----
reset(); const K2 = obj('ball', 1, -3, .5); EX.objs.push(K2); np = exProject([K2.x, K2.y, K2.z]); hands([pinchAt(np[0], np[1])], 3); assert.strictEqual(EX.hold, K2); exInput(null, .033); assert.strictEqual(K2.state, 'fall');
// ----- view reset, time of day, AR toggle, frame loop -----
EX.yaw = 2; EX.dist = 9; EX.tx = 5; exResetView(); assert(EX.yaw === .7 && EX.dist === 26 && EX.tx === 0);
exTime(0); exTime(.5); exTime(1); EX.ar = true; exApplyAR(); EX.ar = false; exApplyAR();
HAND = []; EX.m = null; let tf = 1000; for (let i = 0; i < 40; i++) { tf += 20; frames.splice(0).forEach((fn) => fn(tf)); }

})();
`);
console.log('explore tests passed');
