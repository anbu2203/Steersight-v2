/* Smoke test: boots the bundle, plays Drive, then opens every mode and runs every effect and filter.
   Catches syntax errors, missing variables and crashes. Does NOT test camera, MediaPipe, WebGL or audio.
   Usage: python build.py && node tests/smoke.js */
const { boot } = require('./harness');
boot(`
const tick = (n, t0 = 1000) => { let t = t0; for (let i = 0; i < n; i++) { t += 17; frames.splice(0).forEach((fn) => fn(t)); } return t; };
setMode('drive'); begin(); tick(120);
// Studio: every effect
setMode('studio'); for (const f of stFX) { STU.fx = f; stApply([60, 50, 200, 150], 0.03); } tick(20);
// Filters: every filter with a synthetic face
const L = Array.from({ length: 478 }, () => ({ x: .5, y: .5 }));
Object.assign(L, { 10: { x: .5, y: .28 }, 152: { x: .5, y: .74 }, 33: { x: .6, y: .46 }, 263: { x: .4, y: .46 }, 1: { x: .5, y: .56 }, 13: { x: .5, y: .64 }, 14: { x: .5, y: .70 },
  61: { x: .44, y: .66 }, 291: { x: .56, y: .66 }, 234: { x: .33, y: .52 }, 454: { x: .67, y: .52 }, 468: { x: .57, y: .46 }, 473: { x: .43, y: .46 } });
vid.readyState = 4; useCam = true; FACE = L; FACEt = 1e12;
setMode('filters'); for (const id of [...FLTS, 'none']) { FLT.id = id; FLT.A = fAnchors(L); FLT.fx[id](sx, FLT.A, 5000, .03); FLT.fx[id](sx, null, 5000, .03); }
tick(30, 1000);
// Paint
setMode('paint'); PNT.strokes.push({ pts: [[10, 10], [50, 60], [90, 20]], c: '#fff', w: 6, rb: false, h: 0 }, { pts: [[10, 10], [50, 60], [90, 20]], c: '#fff', w: 6, rb: true, h: 0 }); tick(20, 1000);
// Explore
setMode('explore'); tick(40, 1000);
// back to Drive
setMode('drive'); tick(30, 1000);
`);
console.log('smoke test passed: all five modes, 9 effects and 6 filters ran without errors');
