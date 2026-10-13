import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const source = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
function setup() {
  const handlers = {}, timers = new Map();
  let next = 0, starts = 0, stops = 0;
  const document = { addEventListener: (name, fn) => handlers[name] = fn };
  const context = vm.createContext({ document, window: { addEventListener() {} }, Date, Math,
    setTimeout(fn) { timers.set(++next, fn); return next; }, clearTimeout(id) { timers.delete(id); },
    startSnippetPreview() { starts++; }, stopSnippetPreview() { stops++; }
  });
  vm.runInContext(source.slice(source.indexOf('// One pointer gesture'), source.indexOf('async function handleTestConnection')), context);
  vm.runInContext('initGlobalListeners()', context);
  const media = { closest: s => s === '.card-media' ? media : null, contains: () => false };
  const event = (extra = {}) => ({ target: media, pointerId: 1, pointerType: 'touch', button: 0, clientX: 10, clientY: 10, ...extra });
  return { handlers, event, context, flush() { const pending = [...timers.values()]; timers.clear(); pending.forEach(fn => fn()); }, starts: () => starts, stops: () => stops };
}
test('hold latches preview after release and consumes only the thumbnail click', () => {
  const s = setup();
  s.handlers.pointerdown(s.event()); s.flush(); assert.equal(s.starts(), 1);
  const stopsBeforeRelease = s.stops();
  s.handlers.pointerup(s.event());
  s.handlers.pointerout(s.event());
  assert.equal(s.stops(), stopsBeforeRelease);
  assert.equal(vm.runInContext('previewLatched', s.context), true);
  let prevented = false;
  s.handlers.click(s.event({ preventDefault() { prevented = true; }, stopPropagation() {} }));
  assert.equal(prevented, true);
  assert.equal(vm.runInContext('gesture', s.context), null);
});
test('quick tap does not start preview or suppress click', () => {
  const s = setup(); s.handlers.pointerdown(s.event()); s.handlers.pointerup(s.event()); s.flush();
  assert.equal(s.starts(), 0);
  assert.equal(vm.runInContext('suppressClickUntil', s.context), 0);
});
test('scroll, pointer cancellation, and secondary touch cancel pending hold', () => {
  for (const action of ['move', 'cancel', 'multitouch']) {
    const s = setup(); s.handlers.pointerdown(s.event());
    if (action === 'move') s.handlers.pointermove(s.event({ clientY: 40 }));
    if (action === 'cancel') s.handlers.pointercancel(s.event());
    if (action === 'multitouch') s.handlers.pointerdown(s.event({ isPrimary: false, pointerId: 2 }));
    s.flush(); assert.equal(s.starts(), 0, action);
  }
});
test('context menu on thumbnail is prevented', () => {
  const s = setup(); let prevented = false;
  s.handlers.contextmenu(s.event({ preventDefault() { prevented = true; } }));
  assert.equal(prevented, true);
});

test('latched mouse preview survives pointer exit and stops when another gesture begins', () => {
  const s = setup();
  s.handlers.pointerdown(s.event({ pointerType: 'mouse' })); s.flush();
  s.handlers.pointerup(s.event({ pointerType: 'mouse' }));
  const stops = s.stops();
  s.handlers.pointerout(s.event({ pointerType: 'mouse' }));
  assert.equal(s.stops(), stops);
  s.handlers.pointerdown(s.event());
  assert.equal(s.stops(), stops + 1);
  assert.equal(vm.runInContext('previewLatched', s.context), false);
});
