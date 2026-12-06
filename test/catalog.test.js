import test from 'node:test';
import assert from 'node:assert/strict';
import { products as sourceProducts } from '../public/catalog-source.js';
import { audiences, products, readState, filterProducts, stateUrl } from '../public/catalog.js';

const state = url => readState(new URL(url, 'http://localhost'));

test('catalog preserves source identity and calculates evidence-based discounts', () => {
  assert.ok(sourceProducts.length >= 300);
  assert.equal(products.length, sourceProducts.length);
  assert.equal(new Set(products.map(p => p.asin)).size, products.length);
  assert.ok(products.filter(p => p.deal).length >= 100);
  for (const [i, source] of sourceProducts.entries()) {
    const product = products[i];
    assert.equal(product.slug, source.asin.toLowerCase());
    assert.equal(product.price, source.price ?? null);
    assert.equal(product.sourceUrl, source.sourceUrl);
    assert.equal(product.deal, Boolean(source.dealType));
    assert.ok(audiences.includes(product.audience));
    assert.doesNotMatch(product.name, /blu[ -]?ray|dvd|shoe trees?|shoe dryers?|boot dryers?|fracture boots?|cam walker|massager|compression recovery boots?/i);
    if (product.deal) assert.ok(Number.isFinite(product.price));
    if (source.referencePrice) {
      assert.ok(source.referencePrice > source.price);
      assert.equal(product.discountPercent, Math.round((1 - source.price / source.referencePrice) * 100));
    } else assert.equal(product.discountPercent, null);
  }
});

test('every listing contains deals and filters combine', () => {
  const all = filterProducts(state('/deals'));
  assert.ok(all.length >= 100);
  assert.ok(all.every(p => p.deal));
  assert.ok(all.every(p => p.image));
  assert.deepEqual(filterProducts(state('/deals')).map(p => p.asin), all.map(p => p.asin));
  assert.deepEqual(filterProducts(state('/')).map(p => p.asin), all.map(p => p.asin));
  for (const budget of [10, 25, 50, 100, 150]) {
    assert.deepEqual(filterProducts(state(`/${budget}`)).map(p => p.asin),
      all.filter(p => p.price < budget).map(p => p.asin));
  }
  const filtered = filterProducts(state('/50?category=boots&audience=women'));
  assert.ok(filtered.length > 0);
  assert.ok(filtered.every(p => p.category === 'Boots' && p.audience === 'Women' && p.price < 50));
});

test('URL state retains audience, search, category and sort', () => {
  const original = { budget: 100, category: 'Crocs', audience: 'Kids', lightning: false, deals: false, query: 'clog', sort: 'price-desc' };
  const url = stateUrl(original);
  assert.equal(url, '/100?category=crocs&audience=kids&q=clog&sort=price-desc');
  assert.deepEqual(state(url), { path: '/100', ...original });
  const found = filterProducts(state(url));
  assert.ok(found.every(p => p.deal && p.category === 'Crocs' && p.audience === 'Kids' && p.name.toLowerCase().includes('clog')));
  assert.ok(found.every((p, i) => i === 0 || found[i-1].price >= p.price));
  assert.deepEqual(filterProducts(state('/?q=never-found')), []);
  const lightning = filterProducts(state('/?lightning=1'));
  assert.ok(lightning.length > 0);
  assert.ok(lightning.every(p => p.discountPercent > 40));
});
