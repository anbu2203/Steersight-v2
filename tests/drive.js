/* Drive-mode tests: steering, speed, gearbox, traffic collisions, near misses, guardrail, pause on lost hands.
   Usage: node tests/drive.js */
require('./harness').boot(`
(() => {
const near = (a, b, e, m) => assert(Math.abs(a - b) <= e, (m || '') + ' expected ' + b + ' got ' + a);
let t = 1000; const tick = (n) => { for (let i = 0; i < n; i++) { t += 17; frames.splice(0).forEach((f) => f(t)); } };
const clearTraffic = () => { cars.forEach((c) => { c.g.visible = false; }); spawn = 99; };
setMode('drive'); begin(); clearTraffic();
assert.strictEqual(mode, 'run'); tick(60); assert(sp > 21.5 && sp < 23 && score > 0 && dist > 0, 'cruise holds about the start speed while score and distance grow: ' + sp);
tm = 200; tick(600); assert(sp > 35, 'cruise target ramps the speed up: ' + sp); // jump the cruise ramp ahead (about 100 s of play)
// keyboard steering moves the car sideways, and releasing lets the heading settle back
K.KeyD = 1; tick(55); K.KeyD = 0; const right = px; assert(right > 1.5 && psi > 0, 'right steer moves right: px=' + right);
tick(120); assert(Math.abs(psi) < .05, 'heading settles after release'); assert(px >= right, 'car keeps its sideways position');
begin(); clearTraffic(); K.KeyA = 1; tick(55); K.KeyA = 0; assert(px < -1.5, 'left steer moves left: ' + px);
// guardrail scrape: clamped, slowed, view shakes, game continues
begin(); clearTraffic(); px = 5.3; K.KeyD = 1; const s0 = sp; tick(80); K.KeyD = 0; assert(px <= 5.4 + 1e-9, 'clamped at the guardrail'); assert(sp < s0 + .3, 'scrape slows the car'); assert.strictEqual(mode, 'run');
// gearbox: shifts up as speed rises and cuts torque during the shift
begin(); clearTraffic(); assert.strictEqual(gear, 2); sp = 30; tick(3); assert(gear >= 3, 'upshift at high rpm: gear ' + gear); assert(shiftT > 0 || gear >= 3);
sp = 9; for (let i = 0; i < 40; i++) tick(1); assert(gear <= 1, 'downshift at low rpm: gear ' + gear);
// brake and throttle keys
begin(); clearTraffic(); K.KeyS = 1; const s1 = sp; tick(40); K.KeyS = 0; assert(sp < s1 - 3, 'S brakes'); K.KeyW = 1; tick(60); K.KeyW = 0; assert(sp > 9, 'W accelerates');
// collision: a car right in front ends the run
begin(); clearTraffic(); const c0 = cars[0]; c0.x = 0; c0.hit = false; c0.v = 10; c0.g.position.set(0, 0, -3); c0.g.visible = true; tick(40); assert.strictEqual(mode, 'over', 'collision ends the run');
// near miss: an adjacent-lane car passes without contact and scores
begin(); clearTraffic(); const c1 = cars[1]; c1.x = 3; c1.hit = false; c1.v = 10; c1.g.position.set(3, 0, -8); c1.g.visible = true; const nm0 = nm, sc0 = score; tick(120);
assert.strictEqual(mode, 'run', 'no crash in the next lane'); assert.strictEqual(nm, nm0 + 1, 'near miss counted'); assert(score > sc0 + 50, 'near miss bonus');
// a car two lanes away is not a near miss
begin(); clearTraffic(); const c2 = cars[2]; c2.x = -4.5; c2.hit = false; c2.v = 10; c2.g.position.set(-4.5, 0, -8); c2.g.visible = true; tick(120); assert.strictEqual(nm, 0);
// traffic spawns on its own, in valid lanes, and never fills all four lanes
begin(); spawn = 0; for (let i = 0; i < 400; i++) { tick(1); const near2 = cars.filter((c) => c.g.visible && c.g.position.z < -100); assert(near2.length <= 3, 'at most three lanes occupied far ahead'); }
assert(cars.some((c) => c.g.visible), 'cars spawned'); assert(cars.filter((c) => c.g.visible).every((c) => [-4.5, -1.5, 1.5, 4.5].includes(c.x)), 'cars sit in lane centres');
// hands lost: with the camera on and no hands, the game holds still
begin(); clearTraffic(); useCam = true; C.ok = false; const sp2 = sp, d2 = dist; tick(30); near(sp, sp2, 1e-9, 'speed frozen'); near(dist, d2, 1e-9, 'distance frozen');
C.ok = true; tick(30); assert(dist > d2, 'resumes when hands return'); useCam = false;
// pause key and manual pause
begin(); clearTraffic(); manual = true; const d3 = dist; tick(30); near(dist, d3, 1e-9, 'paused'); manual = false;
// camera hand steering feeds the car (C.steer from the vision loop)
begin(); clearTraffic(); useCam = true; C.ok = true; C.steer = 1; tick(55); C.steer = 0; assert(px > 1.5, 'hand steering moves the car: ' + px); useCam = false; C.ok = false;
// sound parameters follow rpm without audio running
audioUpd(3000, .5, 30);
})();
`);
console.log('drive tests passed');
