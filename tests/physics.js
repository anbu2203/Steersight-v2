/* Numeric check of the driving model. The equations mirror src/js/13-loop.js.
   Prints speed/gear/rpm over time and the lateral response to a 2 s full-right steer.
   Usage: node tests/physics.js */
const RT = [500, 300, 200, 140, 105, 80];            // rpm per m/s for gears 1-6
let sp = 22, gear = 2, shift = 0, psi = 0, yr = 0, px = 0, tm = 0;
const dt = 1 / 60, out = [];
for (let i = 0; i < 60 * 130; i++) {
  tm += dt;
  const target = 22 + Math.min(26, tm * 0.2);
  const thr = Math.max(0, Math.min(1, (target - sp) * 0.6));
  if (shift > 0) shift -= dt;
  const acc = (shift > 0 ? 0 : thr * 7 * (1 - sp / 62)) - 0.0009 * sp * sp - 0.12;
  sp = Math.max(8, sp + acc * dt);
  const rpm = sp * RT[gear];
  if (rpm > 5600 && gear < 5) { gear++; shift = 0.25; } else if (rpm < 2000 && gear > 0) { gear--; shift = 0.15; }
  const steer = i >= 300 && i < 420 ? 1 : 0;          // full right from t=5 s to t=7 s
  yr += ((steer * 18 / Math.max(sp, 5) - 2.5 * psi) - yr) * Math.min(1, 9 * dt);
  psi += yr * dt; px += sp * Math.sin(psi) * dt;
  if (i === 420) out.push(`after 2 s full steer: lateral ${px.toFixed(1)} m, heading ${(psi * 57.3).toFixed(0)} deg`);
  if (i === 720) out.push(`3 s after release: lateral ${px.toFixed(1)} m, heading ${(psi * 57.3).toFixed(1)} deg`);
  if (i % 1200 === 0) out.push(`t=${i / 60 | 0}s  ${Math.round(sp * 3.6)} km/h  gear ${gear + 1}  ${Math.round(sp * RT[gear])} rpm`);
}
console.log(out.join('\n'));
