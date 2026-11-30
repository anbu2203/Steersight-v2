/* Shared test harness: loads dist/steersight.html's script against stand-in objects, then runs extra
   test code inside the same scope. 2D canvases are RECORDING contexts (every drawing call is logged in
   ctx.calls and getImageData returns real pixel buffers); three.js is a stand-in (tests/three_stub.js) that keeps object
   positions but renders nothing, so 3D output is not tested here - only the logic around it. No real camera, WebGL, audio or MediaPipe. */
const fs = require('fs'), path = require('path');

function ctx2d() {
  const calls = [];
  const target = {
    calls,
    getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(1, w * h * 4)).fill(110) }),
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
    measureText: () => ({ width: 10 }),
  };
  return new Proxy(target, {
    get: (t, k) => (k in t ? t[k] : (...a) => { calls.push([k, ...a]); }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
}

function boot(extra = '') {
  const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'steersight.html'), 'utf8');
  const js = html.match(/<script>\n([\s\S]*?)\n<\/script>/)[1];
  (0, eval)(fs.readFileSync(path.join(__dirname, 'three_stub.js'), 'utf8'));   // defines globalThis.THREE
  const frames = [], cache = new Map();
  const el = () => {
    const classes = new Set();
    return { style: {}, classList: { contains: (c) => classes.has(c), add: (c) => classes.add(c), remove: (c) => classes.delete(c), toggle: (c, on) => { (on ? classes.add(c) : classes.delete(c)); } },
      addEventListener() {}, querySelector: () => ({}), parentNode: { querySelector: () => ({}) }, getContext: () => ctx2d(), dataset: {},
      setAttribute() {}, click() {}, play() { return Promise.resolve(); }, toBlob(cb) { cb({ size: 1 }); }, captureStream: () => ({}),
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }),
      clientWidth: 960, clientHeight: 540, width: 640, height: 480, textContent: '', value: '', checked: false };
  };
  Object.assign(global, {
    frames, __all: {}, assert: require('assert'),
    requestAnimationFrame: (fn) => { frames.push(fn); },
    document: { hidden: false, body: { dataset: {} }, querySelector: (s) => { if (!cache.has(s)) cache.set(s, el()); return cache.get(s); },
      querySelectorAll: (s) => (global.__all && global.__all[s]) || [], createElement: () => el() },
    addEventListener: () => {}, localStorage: { getItem: () => null, setItem() {} },
    matchMedia: () => ({ matches: false }), innerWidth: 1280, innerHeight: 720,
    performance: { now: () => Date.now() },
    URL: { createObjectURL: () => 'blob:x', revokeObjectURL() {} },
    MediaRecorder: class { static isTypeSupported() { return true; } start() {} stop() { if (this.onstop) this.onstop(); } },
    Image: class {},
  });
  Object.defineProperty(global, 'navigator', { value: {}, configurable: true, writable: true });
  // top-level const/let become var so appended test code can reach them
  const run = (code) => eval(code);
  return run(js.replace(/\bconst /g, 'var ').replace(/\blet /g, 'var ') + '\n' + extra);
}
module.exports = { boot };
