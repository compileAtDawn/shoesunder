import test from 'node:test';
import assert from 'node:assert/strict';

test('mouse zoom ends on scroll, touch zoom holds the page still until release or cancellation', async () => {
  const saved = Object.fromEntries(['document', 'window', 'location', 'setTimeout', 'clearTimeout'].map(key => [key, globalThis[key]]));
  const documentEvents = new Map(), windowEvents = new Map(), timers = [];
  const rootClasses = new Set();
  const imageEvents = new Map();
  const artClasses = new Set();
  const art = { classList: { add: value => artClasses.add(value), remove: value => artClasses.delete(value) } };
  const card = {};
  const image = {
    isConnected: true,
    addEventListener(type, listener, options) {
      assert.equal(options.passive, false);
      imageEvents.set(type, listener);
    },
    removeEventListener(type, listener) {
      assert.equal(imageEvents.get(type), listener);
      imageEvents.delete(type);
    },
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
    documentElement: { classList: { add: value => rootClasses.add(value), remove: value => rootClasses.delete(value) } },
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

    const finger = { identifier: 3, clientX: 50, clientY: 50 };
    const startTouch = () => documentEvents.get('touchstart')({ touches: [finger], changedTouches: [finger], target: image });
    const drag = { touches: [{ ...finger, clientY: 160 }], cancelable: true, preventDefault() { this.defaultPrevented = true; } };
    startTouch();
    imageEvents.get('touchmove')(drag);
    timers.at(-1)();
    assert.ok(!drag.defaultPrevented && !artClasses.has('is-zoomed') && !rootClasses.size);
    assert.ok(!imageEvents.has('touchmove'));

    startTouch();
    timers.at(-1)();
    assert.ok(rootClasses.has('photo-hold-active'));
    imageEvents.get('touchmove')(drag);
    assert.ok(drag.defaultPrevented);
    windowEvents.get('scroll')();
    const secondFinger = { identifier: 4 };
    documentEvents.get('touchstart')({ touches: [finger, secondFinger], changedTouches: [secondFinger], target: image });
    documentEvents.get('touchend')({ changedTouches: [secondFinger] });
    assert.ok(artClasses.has('is-zoomed') && rootClasses.has('photo-hold-active'));
    documentEvents.get('touchend')({ changedTouches: [finger], cancelable: true, preventDefault() {} });
    assert.ok(!artClasses.has('is-zoomed'));
    assert.ok(!rootClasses.size && !imageEvents.size);

    startTouch();
    timers.at(-1)();
    documentEvents.get('touchcancel')({ changedTouches: [finger] });
    assert.ok(!artClasses.has('is-zoomed') && !rootClasses.size && !imageEvents.size);
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  }
});
