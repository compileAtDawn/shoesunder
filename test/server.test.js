import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { plainText } from '../scripts/collect-amazon.js';
import { app } from '../server.js';
import { brands, products, distinctOffers, filterProducts, readState } from '../public/catalog.js';
import { brandArtwork } from '../public/brand-artwork.js';
import { featuredAsins, featuredEditions, picksForDate, nextPicksCountdown } from '../public/todays-picks.js';

test('direct today entry stays in sync with the main page', async () => {
  const shell = await readFile('public/index.html', 'utf8');
  assert.equal(await readFile('public/today/index.html', 'utf8'), shell);
  assert.match(shell, /<form id="catalog-search".*action="\/" method="get"/);
  assert.match(shell, /<a href="\/today" data-link>Today’s picks<\/a>/);
  assert.match(shell, /<dialog id="catalog-filters" aria-labelledby="filters-title">/);
  assert.match(shell, /<main id="app" tabindex="-1"><\/main>/);
});

test('server serves catalog and deal routes, assets and 404s', async () => {
  await new Promise(resolve => app.listen(0, resolve));
  const base = `http://127.0.0.1:${app.address().port}`;
  const deal = products.find(p => p.deal && p.discountPercent);
  try {
    for (const path of ['/', '/25', '/deals', '/today', '/category/boots', `/shoe/${deal.slug}`]) {
      const response = await fetch(base + path);
      assert.equal(response.status, 200, path);
      assert.match(await response.text(), /ShoesUnder/);
    }
    for (const [slug, title] of Object.entries({
      about: 'About ShoesUnder', 'editorial-standard': 'Editorial standard',
      'affiliate-disclosure': 'Affiliate disclosure', privacy: 'Privacy',
      terms: 'Terms of use', contact: 'Contact ShoesUnder'
    })) {
      const response = await fetch(`${base}/${slug}`);
      assert.equal(response.status, 200);
      const html = await response.text();
      assert.ok(html.includes(`<h1>${title}</h1>`));
      assert.ok(html.includes(`href="/${slug}" aria-current="page"`));
      assert.doesNotMatch(html, /src="\/(?:app|shortlist)\.js/);
    }
    assert.equal((await fetch(base + '/missing')).status, 404);
  } finally { await new Promise(resolve => app.close(resolve)); }
});

test('daily editions rotate real displayable deals across the four audiences', () => {
  const start = Date.UTC(2026, 11, 6, 12);
  assert.equal(featuredEditions.length, 4);
  assert.equal(new Set(featuredAsins).size, featuredAsins.length);
  const editions = featuredEditions.map((_, day) => picksForDate(start + day * 86400000));
  for (const picks of editions) {
    assert.equal(picks.length, 8);
    assert.deepEqual(new Set(picks.map(p => p.audience)), new Set(['Women', 'Men', 'Kids', 'Unisex']));
    assert.ok(['Women', 'Men', 'Kids', 'Unisex'].every(audience => picks.filter(p => p.audience === audience).length === 2));
    assert.ok(picks.every(p => p.deal && p.image && p.price !== null));
  }
  assert.notDeepEqual(editions[0].map(p => p.asin), editions[1].map(p => p.asin));
  assert.deepEqual(picksForDate(start + 4 * 86400000).map(p => p.asin), editions[0].map(p => p.asin));
  assert.equal(nextPicksCountdown(Date.UTC(2026, 11, 6, 23, 59, 59, 100)), '00:00:01');
  assert.equal(nextPicksCountdown(Date.UTC(2026, 11, 6, 23)), '01:00:00');
});

test('rendered cards and detail show discount basis and audience', async () => {
  const saved = Object.fromEntries(['document', 'window', 'location'].map(key => [key, globalThis[key]]));
  const elements = new Map();
  const listeners = new Map();
  const clickHandlers = [];
  const controls = { innerHTML: '' };
  const drawer = {
    open: false,
    showModal() { this.open = true; },
    close() { this.open = false; },
    addEventListener() {},
    querySelector(selector) { return selector === '.filter-controls' ? controls : {}; }
  };
  function openFilters() {
    const trigger = { closest: selector => selector === '#open-filters' ? trigger : null };
    for (const handler of clickHandlers) handler({ target: trigger });
    assert.ok(drawer.open);
    return controls.innerHTML;
  }
  const budgetLinks = html => html.match(/<nav class="budget-shortcuts"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? '';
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
    getElementById(id) { return id === 'catalog-filters' ? drawer : null; },
    addEventListener(type, fn) { if (type === 'click') clickHandlers.push(fn); }
  };
  globalThis.window = { addEventListener(type, fn) { listeners.set(type, fn); } };
  globalThis.location = new URL('http://localhost/');
  try {
    await import('../public/app.js');
    const home = elements.get('#app').innerHTML;
    assert.ok(home.includes('id="home-title"'));
    assert.ok(home.includes('href="#shop">Browse all deals'));
    assert.ok(home.includes(`class="card-details home-feature-link" href="/shoe/${picksForDate()[0].slug}?from=%2F" data-link aria-haspopup="dialog"`));
    const all = distinctOffers(filterProducts(readState(location)));
    assert.match(home, /<nav class="category-index" aria-label="Shop by category">/);
    assert.ok(home.includes('href="/category/boots" data-link>Boots</a>'));
    assert.ok(home.includes('href="/?audience=women" data-link>Women</a>'));
    assert.ok(home.includes(`${all.length.toLocaleString('en-US')} deals`));
    const facets = openFilters();
    for (const id of ['brand', 'size', 'color', 'material', 'offer']) {
      assert.ok(facets.includes(`id="${id}-filter"`));
    }
    const quickBudgets = budgetLinks(home);
    assert.ok(quickBudgets.startsWith('<a href="/" data-link aria-current="page"><span>Any</span> <strong>budget</strong></a>'));
    for (const n of [10, 25, 50, 100, 150]) assert.ok(quickBudgets.includes(`href="/${n}" data-link><span>Under</span> <strong>$${n}</strong></a>`));
    assert.equal((home.match(/class="product-card"/g) || []).length, 50);
    assert.equal((home.match(/<h3><a class="card-details"/g) || []).length, 50);
    assert.doesNotMatch(home, /View details/);
    assert.equal((home.match(/class="card-amazon"/g) || []).length, 50);
    assert.ok(home.includes(`class="card-amazon" href="${all[0].productUrl}" target="_blank" rel="noopener noreferrer"`));
    assert.ok(home.includes(`/shoe/${all[0].slug}?from=%2F"`));
    assert.ok(home.includes('href="/?page=2"'));
    globalThis.location = new URL('http://localhost/?page=2');
    listeners.get('popstate')();
    assert.doesNotMatch(elements.get('#app').innerHTML, /id="home-title"/);
    assert.ok(elements.get('#app').innerHTML.includes(`/shoe/${all[50].slug}?from=%2F%3Fpage%3D2"`));
    globalThis.location = new URL('http://localhost/?brand=adidas');
    listeners.get('popstate')();
    const branded = elements.get('#app').innerHTML;
    assert.doesNotMatch(branded, /id="home-title"/);
    assert.match(branded, /aria-label="Remove adidas filter"/);
    assert.ok(budgetLinks(branded).includes('href="/50?brand=adidas"'));
    const typical = products.find(p => p.deal && p.referencePriceType === 'typical');
    if (typical) {
      globalThis.location = new URL('http://localhost/shoe/' + typical.slug);
      listeners.get('popstate')();
      const offer = elements.get('#app').innerHTML;
      assert.match(offer, /% off typical price/);
      assert.doesNotMatch(offer.split('Product information')[0], /% off list price/);
    }
    for (const brand of brands) {
      const file = brandArtwork.get(brand.toLowerCase());
      if (file) assert.ok(facets.includes('src="/assets/brands/' + file + '"'), brand);
    }
    globalThis.location = new URL('http://localhost/category/running');
    listeners.get('popstate')();
    const category = elements.get('#app').innerHTML;
    assert.match(category, /href="\/category\/running" data-link aria-current="true">Running/);
    assert.match(home, /% off list price/);
    assert.doesNotMatch(home, /photo-attributes|data-help|card-focus-key/);
    assert.doesNotMatch(home, /class="clear-filters"/);
    const mixed = products.find(p => p.image && p.deal && p.couponPercent && p.discountPercent);
    globalThis.location = new URL('http://localhost/?coupons=only&q=' + mixed.asin);
    listeners.get('popstate')();
    const filtered = elements.get('#app').innerHTML;
    const mixedLabel = `${mixed.discountPercent}% off ${mixed.referencePriceType} price · ${mixed.couponPercent}% coupon`;
    assert.match(filtered, /aria-label="Remove With coupons filter"/);
    assert.ok(filtered.includes(`<span class="product-badge">${mixedLabel}</span>`));
    assert.match(filtered, /<small>before coupon<\/small>/);
    globalThis.location = new URL('http://localhost/shoe/' + mixed.slug);
    listeners.get('popstate')();
    const mixedDetail = elements.get('#app').innerHTML;
    assert.ok(mixedDetail.includes(`<span class="detail-art-label">${mixedLabel}</span>`));
    assert.match(mixedDetail, /Clip on Amazon/);
    for (const sort of ['price-asc', 'price-desc', 'discount-desc', 'discount-asc']) {
      globalThis.location = new URL(`http://localhost/?sort=${sort}`);
      listeners.get('popstate')();
      assert.ok(elements.get('#app').innerHTML.includes(`<option value="${sort}" selected>`));
    }
    globalThis.location = new URL('http://localhost/50?category=boots&audience=women');
    listeners.get('popstate')();
    assert.doesNotMatch(elements.get('#app').innerHTML, /id="budget-filter"/);
    assert.ok(budgetLinks(elements.get('#app').innerHTML).startsWith('<a href="/category/boots?audience=women" data-link><span>Any</span> <strong>budget</strong></a>'));
    assert.match(elements.get('#app').innerHTML, /class="clear-filters" href="\/deals"/);
    globalThis.location = new URL('http://localhost/today');
    listeners.get('popstate')();
    const picks = elements.get('#app').innerHTML;
    assert.doesNotMatch(picks, /id="budget-shortcuts"/);
    const edition = picksForDate();
    const lowestPrice = Math.min(...edition.map(p => p.price)).toFixed(2);
    assert.ok(picks.includes(`<p>${edition.length} pairs from $${lowestPrice}</p>`));
    assert.match(picks, /class="picks-panel"/);
    assert.match(picks, /class="picks-lead"/);
    assert.match(picks, /class="picks-timer"[^>]*>\s*<span>Next picks in<\/span>/);
    assert.equal((picks.match(/class="picks-time-tile"/g) || []).length, 3);
    assert.deepEqual([...picks.matchAll(/class="picks-time-next">\d{2}<\/span><\/span><small>([hms])<\/small>/g)].map(match => match[1]), ['h', 'm', 's']);
    assert.equal((picks.match(/class="product-card"/g) || []).length, edition.length);
    assert.equal((picks.match(/class="card-amazon"/g) || []).length, edition.length);
    assert.doesNotMatch(picks, /View details/);
    assert.doesNotMatch(picks, /class="product-meta">Sizes /);
    assert.doesNotMatch(picks, /id="budget-filter"/);
    assert.match(picks, /from=%2Ftoday/);
    globalThis.location = new URL('http://localhost/?q=' + edition[0].asin);
    listeners.get('popstate')();
    const firstCard = html => html.match(/<article class="product-card">[\s\S]*?<\/article>/)[0].replaceAll(/\?from=[^"]+/g, '');
    const catalogCard = firstCard(elements.get('#app').innerHTML);
    assert.equal(firstCard(picks), catalogCard);
    const offer = catalogCard.match(/<span class="product-badge[^"]*">([^<]+)<\/span>/)[1];
    const feature = home.match(/<article class="product-card home-feature">[\s\S]*?<\/article>/)[0];
    assert.ok(feature.includes(`</strong><small class="home-offer">${offer}</small></div>`));
    assert.doesNotMatch(feature, /product-badge/);
    const deal = products.find(p => p.deal && p.discountPercent);
    const motionClasses = new Set();
    elements.get('#app').querySelector = selector => selector === '.detail-art img' ? {
      complete: true, naturalWidth: 100,
      matches: value => value === '.detail-art img',
      classList: { add: value => motionClasses.add(value) }
    } : null;
    globalThis.location = new URL(`http://localhost/shoe/${deal.slug}`);
    listeners.get('popstate')();
    assert.ok(motionClasses.has('is-settling'));
    const detail = elements.get('#app').innerHTML;
    assert.doesNotMatch(detail, /id="budget-shortcuts"/);
    assert.doesNotMatch(detail, /<h1>[^<]*<span class="heading-dot">/);
    assert.match(detail, new RegExp(`${deal.discountPercent}% off list price`));
    assert.match(detail, /Compared with Amazon&#39;s listed/);
    assert.match(detail, new RegExp(deal.audience));
    assert.match(detail, new RegExp(deal.asin));
    assert.match(detail, /Size at observed price/);
    const withSizeGap = products.find(p => p.deal && p.image && p.sizes.includes('8') &&
      p.sizes.includes('9') && !p.sizes.includes('8.5'));
    assert.ok(withSizeGap);
    globalThis.location = new URL(`http://localhost/shoe/${withSizeGap.slug}`);
    listeners.get('popstate')();
    const sizedDetail = elements.get('#app').innerHTML;
    assert.equal(plainText(sizedDetail.match(/<h1>(.*?)<\/h1>/)?.[1] ?? ''), withSizeGap.name);
    assert.match(sizedDetail, /aria-label="8, recorded">8<\/li>/);
    assert.match(sizedDetail, /class="size-cell is-unavailable" aria-label="8.5, not recorded">8.5<\/li>/);
    const relatedCards = sizedDetail.split('<section class="wrap related">')[1];
    assert.match(relatedCards, /class="product-meta">/);
    assert.doesNotMatch(relatedCards, /class="product-meta">Sizes /);
    globalThis.location = new URL(`http://localhost/shoe/${picksForDate()[0].slug}?from=%2Ftoday`);
    listeners.get('popstate')();
    assert.match(elements.get('#app').innerHTML, /class="detail-back-link" href="\/today" data-link>.* Back to deals/);
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  }
});
