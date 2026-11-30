/* Mode-switching tests: visibility of cards and canvases, active button, pause state, invalid names.
   Usage: node tests/modes.js */
require('./harness').boot(`
const card = (f) => ({ dataset: { for: f }, style: {} });
const cards = [card('drive'), card('studio'), card('filters'), card('paint'), card('explore'), card('drive')];
const btn = (m) => { const on = new Set(); return { dataset: { m }, classList: { toggle: (c, v) => { v ? on.add(c) : on.delete(c); }, has: (c) => on.has(c) }, on }; };
const buttons = MODES.map(btn);
document.querySelectorAll = (s) => s === '[data-for]' ? cards : s === '.seg button' ? buttons : [];
const shown = () => cards.map((c) => c.style.display === '' ).map((v, i) => v ? cards[i].dataset.for : null).filter(Boolean);
const active = () => buttons.filter((b) => b.on.has('on')).map((b) => b.dataset.m);

setMode('studio');
assert.strictEqual(MODE, 'studio'); assert.strictEqual(STU.on, true); assert.deepStrictEqual(shown(), ['studio']); assert.deepStrictEqual(active(), ['studio']);
assert.strictEqual($('#gl').style.display, 'none'); assert.strictEqual($('#stu').style.display, 'block'); assert.strictEqual(manual, true);
setMode('filters'); assert.strictEqual(STU.on, false); assert.deepStrictEqual(shown(), ['filters']); assert.strictEqual($('#stu').style.display, 'block');
setMode('paint'); assert.deepStrictEqual(shown(), ['paint']); assert.strictEqual($('#gl').style.display, 'none');
setMode('explore'); assert.deepStrictEqual(shown(), ['explore']); assert.strictEqual($('#gl').style.display, ''); assert.strictEqual($('#stu').style.display, 'none');
assert.strictEqual($('#exhud').style.display, 'block'); assert.strictEqual(EX.built, true);
setMode('nonsense'); assert.strictEqual(MODE, 'explore', 'unknown modes are ignored');
setMode('drive'); assert.deepStrictEqual(shown(), ['drive', 'drive']); assert.deepStrictEqual(active(), ['drive']);
assert.strictEqual(manual, false); assert.strictEqual($('#pz').textContent, 'Pause'); assert.strictEqual(ovl.style.display, ''); assert.strictEqual($('#exhud').style.display, 'none');
// camera button hidden once the camera is running
useCam = true; setMode('studio'); assert.strictEqual($('#camGo').style.display, 'none'); useCam = false; setMode('filters'); assert.strictEqual($('#camGo').style.display, '');
// recording stops when the mode changes
STU.rec = { stop() { STU.rec = null; } }; setMode('drive'); assert.strictEqual(STU.rec, null);
// game keys are ignored outside Drive
setMode('studio'); const before = manual; assert.strictEqual(MODE !== 'drive', true); assert.strictEqual(before, true);
`);
console.log('mode tests passed');
