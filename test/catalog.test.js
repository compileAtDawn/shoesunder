import test from 'node:test';
import assert from 'node:assert/strict';
import { products as sourceProducts } from '../public/catalog-source.js';
import { products, readState, filterProducts, stateUrl } from '../public/catalog.js';

const state = url => readState(new URL(url, 'http://localhost'));
const asins = items => items.map(item => item.asin);

test('maps every snapshot record with stable ASIN routes and provenance', () => {
  assert.equal(sourceProducts.length, 351);
  assert.equal(products.length, sourceProducts.length);
  assert.equal(new Set(asins(products)).size, products.length);
  assert.equal(new Set(products.map(p => p.slug)).size, products.length);
  assert.deepEqual(new Set(products.map(p => p.category)), new Set(['Sneakers', 'Running', 'Everyday', 'Slides', 'Outdoor']));
  for (const [index, source] of sourceProducts.entries()) {
    const product = products[index];
    assert.equal(product.asin, source.asin);
    assert.equal(product.slug, source.asin.toLowerCase());
    assert.equal(product.name, `${source.brand} ${source.title}`);
    assert.equal(product.category, source.category);
    assert.equal(product.price, Number.isFinite(source.price) ? source.price : null);
    assert.equal(product.productUrl, source.productUrl);
    assert.equal(product.sourceUrl, source.sourceUrl);
    assert.equal(product.observedDate, source.observedDate);
    assert.ok(product.image?.endsWith('.svg'));
    assert.equal(product.deal, false);
  }
});

test('budget paths use strict under limits, exclude unknown prices and combine with category', () => {
  for (const budget of [10, 25, 50, 100, 150]) {
    assert.deepEqual(asins(filterProducts(state(`/${budget}`))),
      asins(products.filter(p => p.price !== null && p.price < budget)));
  }
  assert.deepEqual(asins(filterProducts(state('/25?category=running'))),
    asins(products.filter(p => p.category === 'Running' && p.price !== null && p.price < 25)));
  assert.ok(filterProducts(state('/150')).every(p => p.price !== null && p.price < 150));
});

test('search, category and sort round trip through URL state', () => {
  const original = { budget: 50, category: 'Sneakers', deals: false, query: 'adidas', sort: 'price-desc' };
  const url = stateUrl(original);
  assert.equal(url, '/50?category=sneakers&q=adidas&sort=price-desc');
  assert.deepEqual(state(url), { path: '/50', ...original });
  const matched = filterProducts(state(url));
  assert.ok(matched.length > 0);
  assert.ok(matched.every(p => p.category === 'Sneakers' && p.price < 50 && p.name.toLowerCase().includes('adidas')));
  assert.ok(matched.every((p, i) => i === 0 || matched[i - 1].price >= p.price));
  assert.deepEqual(asins(filterProducts(state('/?q=B0C2JZMCPC'))), ['B0C2JZMCPC']);
  assert.deepEqual(asins(filterProducts(state('/category/outdoor'))),
    asins(products.filter(p => p.category === 'Outdoor')));
});

test('unknown prices remain unknown and sort last in either direction', () => {
  const unknown = products.filter(p => p.price === null);
  assert.equal(unknown.length, 4);
  for (const sort of ['price-asc', 'price-desc']) {
    const sorted = filterProducts(state(`/?sort=${sort}`));
    assert.deepEqual(asins(sorted.slice(-unknown.length)), asins(unknown));
    const priced = sorted.slice(0, -unknown.length);
    assert.ok(priced.every(p => Number.isFinite(p.price)));
    assert.ok(priced.every((p, i) => i === 0 || (sort === 'price-asc'
      ? priced[i - 1].price <= p.price : priced[i - 1].price >= p.price)));
  }
});

test('direct deal links and combined deal state yield no unverified deals', () => {
  assert.equal(state('/deals').deals, true);
  const combined = { budget: 50, category: 'Sneakers', deals: true, query: 'court', sort: 'price-desc' };
  assert.equal(stateUrl(combined), '/50?category=sneakers&deals=1&q=court&sort=price-desc');
  assert.deepEqual(state(stateUrl(combined)), { path: '/50', ...combined });
  assert.deepEqual(filterProducts(state('/deals')), []);
  assert.deepEqual(filterProducts(state(stateUrl(combined))), []);
  assert.deepEqual(filterProducts(state('/?q=never-found')), []);
});
