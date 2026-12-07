import test from 'node:test';
import assert from 'node:assert/strict';
import { products as sourceProducts } from '../public/catalog-source.js';
import { productName } from '../public/product-name.js';
import { parseCard } from '../scripts/collect-amazon.js';
import { audiences, brands, shoeSizes, availableSizes, availableMaterials, colors, materials, products, readState, filterProducts, distinctOffers, paginateProducts, stateUrl } from '../public/catalog.js';

const state = url => readState(new URL(url, 'http://localhost'));

test('pagination starts after 50 matches and clamps out-of-range pages', () => {
  const matches = Array.from({ length: 51 }, (_, i) => i + 1);
  const first = paginateProducts(matches, '1');
  assert.deepEqual(first.items, matches.slice(0, 50));
  assert.equal(paginateProducts(first.items, '2').pageCount, 1);
  assert.deepEqual(paginateProducts(matches, '99'), {
    page: 2, pageCount: 2, items: [51], total: 51, first: 51, last: 51
  });
  for (const value of [null, '0', '-2', '1.5', 'abc']) {
    assert.deepEqual(paginateProducts(matches, value), first);
  }
  assert.deepEqual(paginateProducts([], '2').items, []);
});

test('the Realtree search and variant cards collapse only when their offers match', () => {
  const search = filterProducts(state('/?q=classic+lined+realtree'));
  const generic = search.find(product => product.asin === 'B0DG6NW3KT');
  const variant = search.find(product => product.asin === 'B0DBMX237Y');
  assert.ok(generic && variant?.offerVariant);
  assert.deepEqual(distinctOffers([generic, variant]), [variant]);
  assert.deepEqual(distinctOffers([generic]), [generic]);
  const changed = { ...generic, price: generic.price + 1 };
  assert.deepEqual(distinctOffers([changed, variant]), [changed, variant]);
});

test('catalog preserves source identity and calculates evidence-based discounts', () => {
  assert.ok(sourceProducts.length >= 300);
  assert.equal(products.length, sourceProducts.length);
  assert.equal(new Set(products.map(p => p.asin)).size, products.length);
  assert.ok(products.filter(p => p.deal).length >= 100);
  for (const [i, source] of sourceProducts.entries()) {
    const product = products[i];
    assert.equal(product.slug, source.asin.toLowerCase());
    assert.equal(product.title, source.title);
    assert.equal(product.name, productName(source));
    assert.equal(product.price, source.price ?? null);
    assert.equal(product.sourceUrl, source.sourceUrl);
    assert.equal(product.deal, source.dealType === 'reference-price' && source.referencePrice > source.price ||
      source.dealType === 'coupon' && source.couponPercent > 0 && source.couponPercent <= 100 && source.price > 0);
    assert.ok(audiences.includes(product.audience));
    assert.doesNotMatch(product.title, /blu[ -]?ray|dvd|shoe trees?|shoe dryers?|boot dryers?|fracture boots?|cam walker|massager|compression recovery boots?/i);
    if (product.deal) assert.ok(Number.isFinite(product.price));
    if (source.referencePrice) {
      assert.ok(source.referencePrice > source.price);
      assert.equal(product.discountPercent, Math.round((1 - source.price / source.referencePrice) * 100));
    } else assert.equal(product.discountPercent, null);
  }
});

test('new Amazon records get display names while keeping their original titles', () => {
  const examples = [
    ['adidas', "Women's VL Court 3.0 Sneakers", 'Sneakers', 'adidas VL Court 3.0'],
    ['Nike', "Unisex Kids’ Flex Runner 4 Running Shoes - Boys Girls Toddlers & Baby Sneakers", 'Running', 'Nike Flex Runner 4'],
    ['ASICS', 'Men’s GT-2000 14 Running Shoe', 'Running', 'ASICS GT-2000 14'],
    ['Crocs', 'Unisex-Adult Crocs Classic Clog', 'Crocs', 'Crocs Classic Clog'],
    ['adidas', 'Adilette Shower Slides for Men and Women', 'Slides', 'adidas Adilette Shower'],
    ['Merrell', "Girls’ Moab Speed 2 Low Waterproof (Little Kid/Big Kid)", 'Outdoor', 'Merrell Moab Speed 2 Low Waterproof'],
    ['Unspecified', 'Dr. Martens unisex-adult Embury Leather Chelsea Boot', 'Boots', 'Dr. Martens Embury Leather Chelsea'],
    ['Unspecified', 'Unisex Sneakers', 'Sneakers', 'Style B000000001'],
  ];
  for (const [brand, title, category, expected] of examples) {
    const card = `<div data-cy="title-recipe"><h2 class="s-line-clamp-1">${brand}</h2><h2 class="a-text-normal">${title}</h2></div>`;
    const record = parseCard(card, 'B000000001', category, 'https://www.amazon.com/s?k=shoe', '2026-12-06');
    assert.equal(productName(record), expected);
    assert.equal(record.title, title);
  }
});

test('search finds a model by its display name or its original Amazon title', () => {
  for (const query of ['adidas VL Court 3.0', "adidas Women's VL Court 3.0 Sneakers"]) {
    const matches = filterProducts({ ...state('/'), query });
    assert.ok(matches.some(p => p.name === 'adidas VL Court 3.0' && p.category === 'Sneakers' && p.audience === 'Women'));
  }
});

test('every listing contains deals and filters combine', () => {
  const all = filterProducts(state('/deals'));
  assert.ok(all.length >= 100);
  assert.ok(all.every(p => p.deal));
  assert.ok(all.every(p => p.image));
  assert.deepEqual(filterProducts(state('/deals')).map(p => p.asin), all.map(p => p.asin));
  assert.deepEqual(filterProducts(state('/')).map(p => p.asin), all.map(p => p.asin));
  assert.equal(stateUrl(state('/')), '/');
  assert.deepEqual(filterProducts(state('/?pickFor=women&pickUnder=50')), filterProducts(state('/50?audience=women')));
  for (const budget of [10, 25, 50, 100, 150]) {
    assert.deepEqual(filterProducts(state(`/${budget}`)).map(p => p.asin),
      all.filter(p => p.price < budget).map(p => p.asin));
  }
  const filtered = filterProducts(state('/50?category=boots&audience=women'));
  assert.ok(filtered.length > 0);
  assert.ok(filtered.every(p => p.category === 'Boots' && p.audience === 'Women' && p.price < 50));
});

test('Slides & Crocs combines both categories and preserves individual category links', () => {
  const combined = state('/category/slides-and-crocs');
  assert.equal(combined.category, 'Slides & Crocs');
  assert.equal(stateUrl(combined), '/category/slides-and-crocs');
  const matches = filterProducts(combined);
  assert.deepEqual(matches, filterProducts(state('/')).filter(p => p.category === 'Slides' || p.category === 'Crocs'));
  for (const category of ['Slides', 'Crocs']) {
    const individual = filterProducts(state('/category/' + category.toLowerCase()));
    assert.ok(individual.length);
    assert.deepEqual(individual, matches.filter(p => p.category === category));
  }
  const scoped = state('/50?category=slides-and-crocs&audience=kids');
  assert.equal(stateUrl(scoped), '/50?category=slides-and-crocs&audience=kids');
  assert.deepEqual(filterProducts(scoped), matches.filter(p => p.price < 50 && p.audience === 'Kids'));
});

test('URL state retains brand, audience, search, category and sort', () => {
  const original = { budget: 100, category: 'Crocs', brands: ['Crocs'], audience: 'Kids', size: null, color: null, material: null, lightning: false, deals: false, query: 'clog', sort: 'price-desc' };
  const url = stateUrl(original);
  assert.equal(url, '/100?category=crocs&brand=crocs&audience=kids&q=clog&sort=price-desc');
  assert.deepEqual(state(url), { path: '/100', ...original, offerType: 'all' });
  const found = filterProducts(state(url));
  assert.ok(found.every(p => p.deal && p.category === 'Crocs' && p.audience === 'Kids' && p.name.toLowerCase().includes('clog')));
  assert.ok(found.every((p, i) => i === 0 || found[i-1].price >= p.price));
  assert.deepEqual(filterProducts(state('/?q=never-found')), []);
  const lightning = filterProducts(state('/?lightning=1'));
  assert.ok(lightning.length > 0);
  assert.ok(lightning.every(p => p.discountPercent > 40));
});

test('offer type keeps combined offers in both selections and preserves legacy links', () => {
  const all = filterProducts(state('/'));
  for (const [query, type, expected] of [
    ['only', 'coupon', all.filter(p => p.couponPercent > 0)],
    ['0', 'reference', all.filter(p => p.referencePrice > p.price)],
    ['1', 'all', all], ['unknown', 'all', all]
  ]) {
    const selected = state('/?coupons=' + query);
    assert.equal(selected.offerType, type);
    assert.deepEqual(filterProducts(selected), expected);
    assert.deepEqual(state(stateUrl(selected)), selected);
  }
  assert.ok(all.some(p => p.couponPercent > 0 && p.referencePrice > p.price));
  const scope = '/50?brand=hogent&sort=price-asc';
  const coupons = state(scope + '&coupons=only');
  assert.deepEqual(filterProducts(coupons), filterProducts(state(scope)).filter(p => p.couponPercent > 0));
  assert.deepEqual(state(stateUrl(coupons)), coupons);
});

test('brand filter includes every listed brand and combines with the other filters', () => {
  const all = filterProducts(state('/deals?coupons=1'));
  const brandKey = value => value.trim().toLowerCase();
  const keys = brands.map(brandKey);
  assert.equal(new Set(keys).size, brands.length);
  assert.deepEqual(new Set(keys), new Set(all.map(p => brandKey(p.brand))));
  for (const brand of brands) {
    const chosen = state('/deals?coupons=1&brand=' + encodeURIComponent(brand.toUpperCase()));
    assert.deepEqual(chosen.brands, [brand]);
    assert.deepEqual(state(stateUrl(chosen)), chosen);
    assert.deepEqual(filterProducts(chosen), all.filter(p => brandKey(p.brand) === brandKey(brand)));
  }
  const baseline = state('/50?category=sneakers&audience=women&sort=price-asc');
  const expected = filterProducts(baseline).filter(p => p.brand === 'adidas');
  assert.ok(expected.length);
  assert.deepEqual(filterProducts({ ...baseline, brands: ['adidas'] }), expected);
  assert.deepEqual(state('/?brand=unknown-test-brand').brands, []);
});

test('multiple brands share a URL, match either brand, and clear independently of other filters', () => {
  const base = state('/100?audience=men&sort=price-asc');
  const selected = state('/100?audience=men&sort=price-asc&brand=nike&brand=asics&brand=NIKE&brand=no-such-brand');
  assert.deepEqual(selected.brands, ['Nike', 'ASICS']);
  assert.deepEqual(state(stateUrl(selected)), selected);
  const expected = filterProducts(base).filter(p => selected.brands.includes(p.brand));
  assert.ok(expected.length);
  assert.deepEqual(filterProducts(selected), expected);
  assert.deepEqual(state(stateUrl({ ...selected, brands: [] })), base);
  const oldLink = state('/?brand=' + encodeURIComponent('WALK·HERO COMFORT AND SUPPORT'));
  assert.deepEqual(oldLink.brands, ['Walk Hero']);
  assert.ok(filterProducts(oldLink).every(p => p.brand === 'Walk Hero' && p.name.startsWith('Walk Hero ')));
  const brandOnly = state('/?brand=nike');
  const missingSize = shoeSizes.find(size => !availableSizes(brandOnly).includes(size));
  assert.ok(missingSize);
  const noMatch = state(stateUrl({ ...brandOnly, size: missingSize }));
  assert.equal(noMatch.size, missingSize);
  assert.equal(filterProducts(noMatch).length, 0);
  assert.ok(filterProducts(state(stateUrl({ ...noMatch, brands: [] }))).length);
});

test('size, color and material filters retain URL state and combine', () => {
  const withMaterial = products.find(product => product.deal && product.image && product.offerVariant && product.materials.length && product.sizes.some(value => /^(\d{1,2}(?:\.\d)?)(?:\s|$)/.test(value)) && product.colorGroup);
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

test('size options require an observed variant price and unavailable selections yield no deals', () => {
  const matching = state('/?category=boots&audience=women');
  const sizes = availableSizes(matching);
  assert.ok(sizes.length > 0);
  const unavailable = shoeSizes.find(size => !sizes.includes(size));
  assert.ok(unavailable);
  const noMatch = state(`/?category=boots&audience=women&size=${unavailable}`);
  assert.equal(noMatch.size, unavailable);
  assert.deepEqual(filterProducts(noMatch), []);
  assert.deepEqual(availableSizes({ ...matching, size: sizes[0] }), sizes);
  for (const size of sizes) {
    const matches = filterProducts({ ...matching, size });
    assert.ok(matches.length > 0);
    assert.ok(matches.every(product => product.offerVariant));
  }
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
