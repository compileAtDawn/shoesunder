import test from 'node:test';
import assert from 'node:assert/strict';

test('hold zoom stays on the tile and resets on scroll or release', async () => {
  const saved = Object.fromEntries(['document', 'window', 'location', 'setTimeout', 'clearTimeout'].map(key => [key, globalThis[key]]));
  const documentEvents = new Map(), windowEvents = new Map(), timers = [];
  const artClasses = new Set();
  const art = { classList: { add: value => artClasses.add(value), remove: value => artClasses.delete(value) } };
  const card = {};
  const image = {
    isConnected: true,
    closest(selector) {
      if (selector === '.product-art img, .detail-art img') return this;
      if (selector === '.product-art, .detail-art') return art;
      if (selector === '.product-card') return card;
      return null;
    }
  };
  globalThis.setTimeout = callback => { timers.push(callback); return timers.length; };
  globalThis.clearTimeout = () => {};
  globalThis.document = {
    title: '',
    querySelector: selector => selector === '#app' ? { innerHTML: '' } : null,
    addEventListener: (type, callback) => documentEvents.set(type, callback)
  };
  globalThis.window = { addEventListener: (type, callback) => windowEvents.set(type, callback) };
  globalThis.location = new URL('http://localhost/');
  try {
    await import('../public/app.js');
    documentEvents.get('pointerdown')({ pointerType: 'mouse', button: 0, isPrimary: true, pointerId: 1, clientX: 50, clientY: 50, target: image });
    timers.at(-1)();
    assert.ok(artClasses.has('is-zoomed'));
    windowEvents.get('scroll')();
    assert.ok(!artClasses.has('is-zoomed'));

    documentEvents.get('pointerdown')({ pointerType: 'mouse', button: 0, isPrimary: true, pointerId: 2, clientX: 50, clientY: 50, target: image });
    timers.at(-1)();
    windowEvents.get('pointerup')({ pointerId: 2 });
    assert.ok(!artClasses.has('is-zoomed'));

    documentEvents.get('touchstart')({ touches: [{}], changedTouches: [{ identifier: 3, clientX: 50, clientY: 50 }], target: image });
    timers.at(-1)();
    documentEvents.get('touchmove')({ touches: [{ identifier: 3, clientX: 50, clientY: 60 }] });
    assert.ok(!artClasses.has('is-zoomed'));
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  }
});
