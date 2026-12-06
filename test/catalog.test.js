import test from 'node:test';
import assert from 'node:assert/strict';
import { products as sourceProducts } from '../public/catalog-source.js';
import { audiences, shoeSizes, availableSizes, availableMaterials, colors, materials, products, readState, filterProducts, stateUrl } from '../public/catalog.js';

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
  const original = { budget: 100, category: 'Crocs', audience: 'Kids', size: null, color: null, material: null, lightning: false, deals: false, query: 'clog', sort: 'price-desc' };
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

test('size, color and material filters retain URL state and combine', () => {
  const withMaterial = products.find(product => product.deal && product.image && product.materials.length && product.sizes.some(value => /^(\d{1,2}(?:\.\d)?)(?:\s|$)/.test(value)) && product.colorGroup);
  assert.ok(withMaterial);
  assert.ok(shoeSizes.length > 0 && colors.length > 0 && materials.length > 0);
  const size = withMaterial.sizes.find(value => /^(\d{1,2}(?:\.\d)?)(?:\s|$)/.test(value)).match(/^(\d{1,2}(?:\.\d)?)/)[1];
  const chosen = { ...state('/'), size, color: withMaterial.colorGroup, material: withMaterial.materials[0] };
  const restored = state(stateUrl(chosen));
  assert.equal(restored.size, size);
  assert.equal(restored.color, withMaterial.colorGroup);
  assert.equal(restored.material, withMaterial.materials[0]);
  const found = filterProducts(restored);
  assert.ok(found.some(product => product.asin === withMaterial.asin));
  assert.ok(found.every(product => product.colorGroup === chosen.color && product.materials.includes(chosen.material) && product.sizes.some(value => /^(\d{1,2}(?:\.\d)?)/.exec(value)?.[1] === chosen.size)));
  assert.equal(state('/?audience=not%20specified').audience, 'Unisex');
});

test('size options come from matching products and an unavailable selection is cleared', () => {
  const matching = state('/?category=boots&audience=women');
  const sizes = availableSizes(matching);
  assert.ok(sizes.length > 0);
  const unavailable = shoeSizes.find(size => !sizes.includes(size));
  assert.ok(unavailable);
  assert.equal(state(`/?category=boots&audience=women&size=${unavailable}`).size, null);
  assert.deepEqual(availableSizes({ ...matching, size: sizes[0] }), sizes);
  assert.ok(sizes.every(size => filterProducts({ ...matching, size }).length > 0));
});

test('material options come from matching products and an unavailable selection is cleared', () => {
  const matching = state('/?category=boots&audience=women');
  const options = availableMaterials(matching);
  assert.ok(options.length > 0);
  const unavailable = materials.find(material => !options.includes(material));
  assert.ok(unavailable);
  assert.equal(state(`/?category=boots&audience=women&material=${unavailable.toLowerCase()}`).material, null);
  assert.deepEqual(availableMaterials({ ...matching, material: options[0] }), options);
  assert.ok(options.every(material => filterProducts({ ...matching, material }).length > 0));
});

test('discount sort orders observed percentages and leaves unverified discounts last', () => {
  for (const mode of ['discount-desc', 'discount-asc']) {
    const chosen = state(`/?sort=${mode}`);
    assert.equal(chosen.sort, mode);
    assert.equal(state(stateUrl(chosen)).sort, mode);
    const ordered = filterProducts(chosen);
    const percentages = ordered.filter(product => product.discountPercent !== null).map(product => product.discountPercent);
    assert.ok(percentages.length > 0);
    assert.ok(percentages.every((value, index) => index === 0 || (mode === 'discount-desc' ? percentages[index - 1] >= value : percentages[index - 1] <= value)));
    assert.ok(ordered.slice(percentages.length).every(product => product.discountPercent === null));
  }
});
