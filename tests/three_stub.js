/* Stand-in for three.js used by the tests (Node harness and browser test). Objects keep real position /
   rotation / scale / visible values (the game stores vehicle positions on them), `add` records children, and
   everything else is permissive. It renders nothing. */
(function (root) {
  const perm = () => {
    const f = function () {};
    const p = new Proxy(f, {
      get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === 'length' ? 0 : k === Symbol.iterator ? function* () {} : p,
      apply: () => p, construct: () => p, set: () => true,
    });
    return p;
  };
  class V {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
    setScalar(s) { this.x = this.y = this.z = s; return this; }
  }
  const node = () => {
    const o = { position: new V(), rotation: new V(), scale: new V(1, 1, 1), children: [], visible: true,
      add(...a) { this.children.push(...a); return this; }, remove() { return this; } };
    return new Proxy(o, { get: (t, k) => (k in t ? t[k] : perm()), set: (t, k, v) => { t[k] = v; return true; } });
  };
  root.THREE = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (t[k] = function () { return node(); })) });
})(typeof window !== 'undefined' ? window : globalThis);
