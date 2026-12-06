import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../server.js';
import { products } from '../public/catalog.js';

test('server serves catalog and deal routes, assets and 404s', async () => {
  await new Promise(resolve => app.listen(0, resolve));
  const base = `http://127.0.0.1:${app.address().port}`;
  const deal = products.find(p => p.deal && p.discountPercent);
  try {
    for (const path of ['/', '/25', '/deals', '/category/boots', `/shoe/${deal.slug}`]) {
      const response = await fetch(base + path);
      assert.equal(response.status, 200, path);
      assert.match(await response.text(), /ShoesUnder/);
    }
    assert.equal((await fetch(base + '/missing')).status, 404);
  } finally { await new Promise(resolve => app.close(resolve)); }
});

test('rendered cards and detail show discount basis and audience', async () => {
  const saved = Object.fromEntries(['document', 'window', 'location'].map(key => [key, globalThis[key]]));
  const elements = new Map();
  const listeners = new Map();
  globalThis.document = {
    title: '',
    querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector, {
        innerHTML: '', hidden: false, attributes: {}, listeners: {},
        addEventListener(type, fn) { this.listeners[type] = fn; },
        setAttribute(name, value) { this.attributes[name] = value; },
        focus() {}
      });
      return elements.get(selector);
    },
    addEventListener() {}
  };
  globalThis.window = { addEventListener(type, fn) { listeners.set(type, fn); } };
  globalThis.location = new URL('http://localhost/');
  try {
    await import('../public/app.js');
    const home = elements.get('#app').innerHTML;
    assert.doesNotMatch(home, /class="hero wrap"/);
    assert.doesNotMatch(home, /class="budget-section wrap"|class="categories wrap"|class="listing-budgets wrap"/);
    assert.match(home, /Over 40% off/);
    assert.doesNotMatch(home, /<h2>Lightning deals over 40% off/);
    assert.match(home, /% off list price/);
    assert.match(home, /id="audience-filter"/);
    assert.doesNotMatch(home, /Deals only/);
    globalThis.location = new URL('http://localhost/deals');
    listeners.get('popstate')();
    assert.match(elements.get('#app').innerHTML, /class="product-card"/);
    globalThis.location = new URL('http://localhost/category/boots?audience=women');
    listeners.get('popstate')();
    assert.match(elements.get('#app').innerHTML, /id="budget-filter"/);
    const deal = products.find(p => p.deal && p.discountPercent);
    globalThis.location = new URL(`http://localhost/shoe/${deal.slug}`);
    listeners.get('popstate')();
    const detail = elements.get('#app').innerHTML;
    assert.match(detail, new RegExp(`${deal.discountPercent}% off list price`));
    assert.match(detail, /Compared with Amazon&#39;s listed/);
    assert.match(detail, new RegExp(deal.audience));
    assert.match(detail, new RegExp(deal.asin));
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  }
});
