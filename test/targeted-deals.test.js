import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { collectTargetedDeals, variantObservation } from '../scripts/targeted-deals.js';
import { productPageBrand, fillMissingBrands } from '../scripts/product-metadata.js';
import { hasDealSavings } from '../public/catalog.js';
import { searchResultPages } from '../scripts/search-pages.js';

const fullPrice = 'B000000001';
const sale = 'B000000002';

test('pagination follows all supplied links and reports an interrupted or looping search', async () => {
  const first = 'https://www.amazon.com/s?k=shoes&page=1';
  const card = '<div data-component-type="s-search-result"></div>';
  const next = page => '<a class="s-pagination-item s-pagination-next" href="/s?k=shoes&amp;page=' + page + '">Next</a>';
  const pages = [];
  for await (const result of searchResultPages(first, async url => {
    const page = Number(new URL(url).searchParams.get('page'));
    return card + (page < 4 ? next(page + 1) : '<span class="s-pagination-next s-pagination-disabled">Next</span>');
  })) pages.push(result.page);
  assert.deepEqual(pages, ['1', '2', '3', '4']);
  await assert.rejects(async () => {
    for await (const _page of searchResultPages(first, async () => card + next(1))) { /* exhaust the pages */ }
  }, /Repeated search page/);
});

function productPage(asin, price, list = '') {
  return `<input id="ASIN" value="${asin}">
    <script>{"dimensions":["color_name","size_name"],"dimensionValuesDisplayData":{
      "${fullPrice}":["Brown Suede","12"],"${sale}":["Black Suede","7"]}}</script>
    <span id="productTitle">Aquatalia Men's Prospero</span>
    <div id="wayfinding-breadcrumbs_feature_div">Men &gt; Shoes &gt; Chelsea Boots</div>
    <div id="corePriceDisplay_desktop_feature_div"><div>
      <span id="apex-pricetopay-accessibility-label">$${price}</span>${list}
    </div></div>
    <div>Other color · List Price: $900.00</div>
    <a id="bylineInfo">Visit the Aquatalia Store</a>`;
}

test('product-page coupons belong to the priced ASIN and preserve its reference-price offer', () => {
  const promo = (text, asin = sale) => `<div id="promoPriceBlockMessage_feature_div" data-csa-c-asin="${asin}">
    <div>Save 20% at checkout <span id="couponTextpctch123" class="couponLabelText">${text}<a href="/terms">Terms</a></span></div></div>`;
  const base = productPage(sale, '42.00');
  const label = promo('Apply 10% coupon ');
  const coupon = variantObservation(base + label, sale).offer;
  assert.deepEqual(coupon, { price: 42, dealType: 'coupon', couponPercent: 10, offerVariant: { size: '7', color: 'Black Suede' } });
  const both = variantObservation(productPage(sale, '42.00', 'List Price: $60.00') + label, sale).offer;
  assert.deepEqual(both, { ...coupon, referencePrice: 60, dealType: 'reference-price' });
  assert.equal(variantObservation(base + label, fullPrice), null);
  for (const other of [promo(''), promo('Apply $10 coupon'), promo('Apply 10.5% coupon'),
    promo('Apply 110% coupon'), promo('Apply 10% coupon', fullPrice),
    '<div id="similar-products"><span id="couponTextother">Apply 30% coupon</span></div>']) {
    assert.equal(variantObservation(base + other, sale).offer, null);
  }
  const legacy = '<div id="couponFeature"></div><div id="couponBadges_feature_div">Coupon: Save 15%</div>';
  assert.equal(variantObservation(base + legacy, sale).offer.couponPercent, 15);
});

test('browse landing cards expose product links and lead to the department’s full results', async () => {
  const root = 'https://www.amazon.com/Mens-Combat-Boots/b/ref=dp_bc_5?ie=UTF8&node=11721162011';
  const all = '/s?i=fashion-mens-shoes&amp;rh=n%3A11721162011&amp;page=1';
  const product = '<a class="a-link-normal octopus-pc-item-link" href="/Canvas-Boot/dp/' + sale + '">Boot</a>';
  const pages = [];
  for await (const page of searchResultPages(root, async url => url === root ? product + product +
      '<a class="octopus-pc-item-link" href="https://example.com/dp/' + fullPrice + '">Other</a>' +
      '<a href="' + all + '">See all results</a>' : 'No results for this selection')) pages.push(page);
  assert.deepEqual(pages[0].browse.map(p => p.asin), [sale]);
  assert.equal(pages[0].tags.length, 0);
  assert.equal(pages[1].sourceUrl, 'https://www.amazon.com' + all.replaceAll('&amp;', '&'));
});

test('category discovery follows child ASINs and publishes only the actual discounted size and color', async () => {
  const card = `<div data-component-type="s-search-result" data-asin="${fullPrice}">
    <div data-cy="title-recipe"><h2 class="s-line-clamp-1">Aquatalia</h2>
    <h2 class="a-text-normal">Men's Prospero</h2></div></div>`;
  const requested = [];
  const load = async url => {
    requested.push(url);
    if (!new URL(url).pathname.startsWith('/dp/')) return card;
    return url.endsWith(sale) ? productPage(sale, '109.76', 'List Price: $450.00') : productPage(fullPrice, '450.00');
  };
  const { verified, examined } = await collectTargetedDeals(load, '2026-12-06');
  const urls = requested.map(url => new URL(url));
  assert.ok(urls.some(url => url.searchParams.get('node') === '11721157011'));
  assert.ok(urls.some(url => /high top canvas/i.test(url.searchParams.get('k'))));
  assert.ok(urls.some(url => /barefoot/i.test(url.searchParams.get('k'))));
  assert.ok(urls.every(url => !/Prospero|Aquatalia|Vans/i.test(url.search)));
  assert.equal(requested.filter(url => url.endsWith(sale)).length, 1);
  assert.deepEqual([...verified.keys()], [sale]);
  assert.deepEqual(examined, new Set([sale, fullPrice]));
  assert.equal(verified.get(sale).productUrl, 'https://www.amazon.com/dp/' + sale);
  assert.equal(verified.get(sale).price, 109.76);
  assert.equal(verified.get(sale).referencePrice, 450);
  assert.deepEqual(verified.get(sale).offerVariant, { size: '7', color: 'Black Suede' });
});

test('brand and variant evidence belong to the selected product', () => {
  const html = productPage(fullPrice, '450.00');
  assert.equal(productPageBrand(html, fullPrice), 'Aquatalia');
  assert.equal(productPageBrand(html, sale), null);
  assert.equal(variantObservation(html, sale), null);
  assert.equal(variantObservation(html, fullPrice).offer, null);
  assert.equal(productPageBrand(html + '<th class="prodDetSectionEntry">Brand</th><td>A &amp; B</td>', fullPrice), 'A & B');
  assert.ok(variantObservation(html + '<div id="productFactsDesktopExpander">Outer material: Canvas</div>', fullPrice).materials.includes('Canvas'));
});

test('the sweep uses the size link supplied by Amazon and records where the discounted variant came from', async () => {
  const childPath = '/dp/' + sale + '/ref=twister_family?th=1&psc=1';
  const card = '<div data-component-type="s-search-result" data-asin="' + fullPrice + '"></div>';
  const events = [];
  const { verified } = await collectTargetedDeals(async url => {
    if (!new URL(url).pathname.startsWith('/dp/')) return card;
    if (url.endsWith(fullPrice)) return productPage(fullPrice, '80.00') +
      '<a href="' + childPath.replace('&', '&amp;') + '">Size 7</a>';
    assert.equal(url, 'https://www.amazon.com' + childPath);
    return productPage(sale, '65.95', 'List Price: $80.00');
  }, '2026-12-06', 'Chelsea', { report: event => events.push(event) });
  assert.equal(verified.get(sale).price, 65.95);
  assert.ok(events.some(e => e.event === 'variant' && e.asin === sale && e.parent === fullPrice));
  assert.ok(events.some(e => e.asin === fullPrice && e.outcome === 'no-measurable-savings'));
  assert.ok(events.some(e => e.asin === sale && e.outcome === 'verified'));
});

test('a full sweep rechecks both active offers and price-only catalog records absent from search', async () => {
  const catalog = [
    { asin: fullPrice, price: 75, referencePrice: 85, dealType: 'reference-price' },
    { asin: sale, price: 90 }
  ];
  const { verified } = await collectTargetedDeals(async url => {
    if (!new URL(url).pathname.startsWith('/dp/')) return 'No results for this selection';
    if (url.endsWith(fullPrice)) return productPage(fullPrice, '75.00', 'List Price: $85.00');
    assert.equal(url, 'https://www.amazon.com/dp/' + sale);
    return productPage(sale, '90.00', 'List Price: $120.00');
  }, '2026-12-06', undefined, { includeDepartments: true, catalog });
  assert.equal(verified.get(fullPrice).referencePrice, 85);
  assert.equal(verified.get(sale).referencePrice, 120);
});

test('a combat boot identified by its breadcrumb can have a discount on only one size', async () => {
  const card = `<div data-component-type="s-search-result" data-asin="${fullPrice}"><div data-cy="title-recipe"><h2 class="a-text-normal">Baggy Foldable Cuff</h2></div></div>`;
  const load = async url => {
    if (!new URL(url).pathname.startsWith('/dp/')) return card;
    const asin = url.split('/').pop();
    return productPage(asin, asin === sale ? '65.95' : '80.00', 'List Price: $80.00')
      .replace("Aquatalia Men's Prospero", 'Baggy Foldable Cuff Canvas Ankle Boot')
      .replace('Chelsea Boots', 'Boots &gt; Combat')
      .replace('"Black Suede","7"', '"Black","10"');
  };
  const { verified } = await collectTargetedDeals(load, '2026-12-06', 'Boots');
  assert.deepEqual([...verified.keys()], [sale]);
  assert.equal(verified.get(sale).category, 'Boots');
  assert.equal(verified.get(sale).style, 'Combat');
  assert.deepEqual(verified.get(sale).offerVariant, { color: 'Black', size: '10' });
});

test('men and women fashion sneaker searches accept a leather pair at a verified discount', async () => {
  for (const department of ['Men', 'Women']) {
    const term = department.toLowerCase() + 's fashion sneakers';
    const load = async url => {
      if (!new URL(url).pathname.startsWith('/dp/')) {
        const params = new URL(url).searchParams;
        if (department === 'Men') {
          assert.equal(params.get('node'), '679312011');
          assert.equal(params.has('k'), false);
        } else {
          assert.equal(params.get('node'), '679394011');
          assert.equal(params.has('k'), false);
        }
        return `<div data-component-type="s-search-result" data-asin="${sale}">
          <div data-cy="title-recipe"><h2 class="a-text-normal">Low Top</h2></div></div>`;
      }
      return productPage(sale, '71.55', 'List Price: $149.00')
        .replace("Aquatalia Men's Prospero", 'Leather Low Top')
        .replace('Men &gt; Shoes &gt; Chelsea Boots', department + ' &gt; Shoes &gt; Fashion Sneakers');
    };
    const { verified } = await collectTargetedDeals(load, '2026-12-06', term);
    assert.equal(verified.get(sale).style, 'Fashion');
    assert.equal(verified.get(sale).audience, department);
    assert.deepEqual(verified.get(sale).materials, ['Leather']);
  }
});

test('a full sweep discovers unranked models through nested shoe departments and verifies their offers', async () => {
  const root = '679337011';
  const branch = '123000';
  const leaf = '123001';
  const other = '123002';
  const card = asin => '<div data-component-type="s-search-result" data-asin="' + asin + '"></div>';
  const row = (node, label) => '<li><a href="/b?node=' + node + '&amp;ref=sr_ex_n_1">' + label + '</a></li>';
  const sidebar = (child, label) => '<div id="departments"><ul>' +
    row(other, 'Clothing') + '<li><span class="a-text-bold">Current department</span></li>' +
    row(child, label) + row(child, label) + '</ul></div>' + row(other, 'Brand');
  const requests = [];
  const load = async input => {
    const url = new URL(input);
    requests.push(url);
    if (url.pathname.startsWith('/dp/')) {
      return productPage(sale, '71.55', 'List Price: $149.00')
        .replace("Aquatalia Men's Prospero", 'Mavise Slip On')
        .replace('Men &gt; Shoes &gt; Chelsea Boots', 'Women &gt; Shoes &gt; Fashion Sneakers')
        .replace('Visit the Aquatalia Store', 'Visit the KARL LAGERFELD Store');
    }
    const node = url.searchParams.get('node') ?? url.searchParams.get('rh')?.slice(2);
    if (node === root) return sidebar(branch, 'Athletic') + '<div>No results for this selection</div>';
    if (node === branch) return sidebar(leaf, 'Fashion Sneakers') + '<div>No results for this selection</div>';
    if (node === leaf) return card(sale);
    return 'No results for this selection';
  };
  const { verified, coverage } = await collectTargetedDeals(load, '2026-12-06', undefined, { includeDepartments: true });
  const record = verified.get(sale);
  assert.equal(record.brand, 'KARL LAGERFELD');
  assert.equal(record.referencePrice, 149);
  assert.equal(record.style, 'Fashion');
  assert.deepEqual(coverage.failedSearches, 0);
  assert.equal(requests.filter(url => url.searchParams.get('node') === leaf).length, 1);
  assert.ok(requests.every(url => !url.href.includes(other) && !/mavise|lagerfeld/i.test(url.search)));
  for (const url of requests.filter(url => url.searchParams.has('node'))) {
    assert.equal(url.searchParams.has('k'), false);
  }
});

test('a verification page or repeated service errors leave the rest of the sweep unexamined', async () => {
  for (const [error, expectedRequests] of [[{ stopCollection: true }, 1], [{ status: 503 }, 3]]) {
    let requests = 0;
    const load = async () => { requests++; throw Object.assign(new Error('unavailable'), error); };
    const { verified, examined, coverage } = await collectTargetedDeals(load, '2026-12-06', undefined, { includeDepartments: true });
    assert.equal(requests, expectedRequests);
    assert.equal(coverage.failedSearches, expectedRequests);
    assert.ok(coverage.skippedSearches > 0);
    assert.equal(coverage.pages + verified.size + examined.size, 0);
  }
});

test('browse and search layouts traverse only descendant departments, even on subsequent pages', async () => {
  const root = '679255011', branch = '123400', leaf = '123401';
  const menu = (ancestry, label) => '<ul aria-labelledby="n-title"><li><a href="/s?rh=n%3A9998">Ancestor</a></li>' +
    '<li><a href="/s?rh=' + encodeURIComponent(ancestry.map(n => 'n:' + n).join(',')) + '">' + label + '</a></li></ul>' +
    '<ul aria-labelledby="brands-title"><li><a href="/b?node=9999">Outside</a></li></ul>';
  const urls = [];
  const { verified, coverage } = await collectTargetedDeals(async input => {
    const u = new URL(input);
    urls.push(u);
    if (u.searchParams.get('node') === root) return menu([root, branch], 'A new department');
    const path = u.searchParams.get('rh');
    if (path === 'n:' + root + ',n:' + branch) {
      return u.searchParams.has('page') ? menu([root, branch, leaf], 'New leaf') :
        '<a rel="next" href="/s?rh=' + encodeURIComponent(path) + '&amp;page=2">Next</a>';
    }
    if (path?.endsWith('n:' + leaf)) return '<div data-component-type="s-search-result" data-asin="' + sale + '"></div>';
    if (u.pathname.includes('/dp/')) return productPage(sale, '42.00', 'List Price: $60.00');
    return 'No results for this selection';
  }, '2026-12-06', undefined, { includeDepartments: true });
  assert.equal(coverage.departmentsDiscovered, 2);
  assert.equal(verified.get(sale).price, 42);
  assert.ok(urls.every(u => !/999[89]/.test(u.search)));
});

test('a partial search rechecks catalog families, follows footwear breadcrumbs and archives full-price results', async () => {
  const other = 'B000000003';
  const events = [];
  const crumb = '<a href="/b?node=8881">Men</a> &gt; <a href="/b?node=679255011">Shoes</a> &gt; ' +
    '<a href="/b?node=8882">New style</a>';
  const { verified, priceOnly, coverage } = await collectTargetedDeals(async input => {
    const u = new URL(input);
    if (u.searchParams.get('node') === '679255011') throw new Error('Unreadable root');
    assert.notEqual(u.searchParams.get('node'), '8881');
    if (u.searchParams.get('node') === '8882') return '<div data-component-type="s-search-result" data-asin="' + other + '"></div>';
    if (u.pathname.endsWith(fullPrice)) return productPage(fullPrice, '75.00').replace('Men &gt; Shoes &gt; Chelsea Boots', crumb);
    if (u.pathname.endsWith(sale)) return productPage(sale, '49.00', 'List Price: $75.00');
    if (u.pathname.endsWith(other)) return productPage(fullPrice, '60.00').replaceAll(fullPrice, other);
    return 'No results for this selection';
  }, '2026-12-06', undefined, { includeDepartments: true, catalog: [{ asin: fullPrice }], report: e => events.push(e) });
  assert.equal(coverage.failedSearches, 1);
  assert.equal(coverage.pending, 0);
  assert.equal(verified.get(sale).sourceUrl, 'https://www.amazon.com/dp/' + sale);
  assert.equal(verified.get(sale).price, 49);
  assert.equal(priceOnly.get(other).price, 60);
  assert.equal(priceOnly.get(other).dealType, undefined);
  assert.ok(events.some(e => e.event === 'variant' && e.parent === fullPrice && e.asin === sale));
  assert.ok(events.some(e => e.event === 'department' && e.node === '8882' && e.sourceUrl.endsWith(fullPrice)));
});

test('a later result link can recover an unreadable catalog ASIN, and saved-page replay stays exact', async () => {
  const linked = '/Listed-Shoe/dp/' + sale + '?th=1';
  const { verified, coverage } = await collectTargetedDeals(async input => {
    const u = new URL(input);
    if (u.pathname === '/dp/' + sale) return productPage(fullPrice, '75.00');
    if (u.pathname.startsWith('/Listed-Shoe/')) return productPage(sale, '49.00', 'List Price: $75.00');
    if (u.pathname.endsWith(fullPrice)) return productPage(fullPrice, '75.00');
    if (u.searchParams.get('node') === '679337011') return '<div data-component-type="s-search-result" data-asin="' + sale +
      '"><a href="' + linked + '">View shoe</a></div>';
    return 'No results for this selection';
  }, '2026-12-06', undefined, { includeDepartments: true, catalog: [{ asin: sale }] });
  assert.equal(coverage.unreadable, 0);
  assert.equal(verified.get(sale).price, 49);
  const captured = [];
  await collectTargetedDeals(async url => {
    captured.push(url);
    return productPage(fullPrice, '75.00');
  }, '2026-12-06', undefined, { productAsins: [fullPrice] });
  assert.deepEqual(captured, ['https://www.amazon.com/dp/' + fullPrice]);
});

test('the next normal sweep publishes a newly discounted size with its photo even when the listing drops out of results', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'shoesunder-sweep-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const pub = join(dir, 'public');
  await mkdir(pub);
  await cp(new URL('../scripts/', import.meta.url), join(dir, 'scripts'), { recursive: true });
  for (const file of ['catalog.js', 'materials.js', 'product-name.js']) {
    await cp(new URL('../public/' + file, import.meta.url), join(pub, file));
  }
  await writeFile(join(dir, 'package.json'), '{"type":"module"}');
  await writeFile(join(pub, 'catalog-source.js'), 'export const products = [];');
  await writeFile(join(pub, 'catalog-metadata.js'), 'export const productMetadata = {};');
  await writeFile(join(pub, 'catalog-images.js'), 'export const productImages = {};');

  const imageDir = new URL('../public/assets/products/', import.meta.url);
  const jpeg = (await readdir(imageDir)).find(f => f.endsWith('.jpg'));
  await cp(new URL(jpeg, imageDir), join(dir, 'photo.jpg'));
  const root = 'https://www.amazon.com/Mens-Shoes/b/ref=dp_bc_3?ie=UTF8&node=679255011';
  const parentUrl = 'https://www.amazon.com/dp/' + fullPrice;
  const childUrl = 'https://www.amazon.com/dp/' + sale;
  const photoUrl = 'https://m.media-amazon.com/images/I/example.jpg';
  const base = { [parentUrl]: productPage(fullPrice, '75.00'), [childUrl]: productPage(sale, '75.00') };
  async function run(pages) {
    await writeFile(join(dir, 'fixture.mjs'), `
      import { readFile } from 'node:fs/promises';
      const pages = ${JSON.stringify(pages)};
      globalThis.fetch = async url => url === ${JSON.stringify(photoUrl)}
        ? new Response(await readFile('photo.jpg'), { headers: { 'content-type': 'image/jpeg' } })
        : new Response(pages[url] ?? 'No results for this selection');
    `);
    const result = spawnSync(process.execPath, ['--import', './fixture.mjs', 'scripts/collect-deals.js'], { cwd: dir, encoding: 'utf8' });
    return result.status;
  }
  assert.equal(await run({ ...base, [root]: '<div data-component-type="s-search-result" data-asin="' + fullPrice + '"></div>' }), 0);
  const archived = await import(pathToFileURL(join(pub, 'catalog-source.js')).href + '?first');
  assert.deepEqual(archived.products.map(p => [p.asin, p.dealType]), [[fullPrice, undefined]]);
  assert.equal(await run({ ...base, [root]: 'Unreadable department page',
    [childUrl]: productPage(sale, '49.00', 'List Price: $75.00') + '<img id="landingImage" src="' + photoUrl + '">' }), 2);
  const { filterProducts, readState } = await import(pathToFileURL(join(pub, 'catalog.js')).href);
  const visible = filterProducts(readState(new URL('http://localhost/')));
  assert.deepEqual(visible.map(p => [p.asin, p.price, p.sizes, p.image]), [[sale, 49, ['7'], '/assets/products/' + sale + '.jpg']]);
  assert.deepEqual(await readFile(join(pub, visible[0].image.slice(1))), await readFile(join(dir, 'photo.jpg')));
});

test('the collector stops on an HTTP 200 Amazon interstitial and retains the catalog', () => {
  const collector = new URL('../scripts/collect-deals.js', import.meta.url);
  const script = `
    let calls = 0;
    globalThis.fetch = async () => {
      calls++;
      return new Response('<title>&nbsp;</title><script>triggerInterstitialChallenge()</script>');
    };
    await import(${JSON.stringify(collector.href)});
    console.log('Requests made', calls);
  `;
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8' });
  assert.equal(run.status, 2, run.stderr);
  assert.match(run.stdout, /verification page/);
  assert.match(run.stdout, /Existing catalog retained/);
  assert.match(run.stdout, /Requests made 1\b/);
});

test('a priced product detail takes precedence over a coupon on a search card', async () => {
  const card = '<div data-component-type="s-search-result" data-asin="' + sale + '">' +
    '<div data-cy="title-recipe"><h2 class="a-text-normal">Sample shoe</h2></div>' +
    '<div data-cy="price-recipe"><span class="a-price" data-a-color="base"><span class="a-offscreen">$42.00</span></span></div>' +
    '<span class="s-coupon-unclipped">Save 10% with coupon</span></div>';
  const events = [];
  const { verified, examined } = await collectTargetedDeals(async url => {
    const location = new URL(url);
    if (location.pathname.endsWith(sale)) return productPage(sale, '42.00');
    if (location.pathname.endsWith(fullPrice)) return productPage(fullPrice, '75.00');
    return card;
  }, '2026-12-06', 'mens boots', { includeDepartments: true, catalog: [], report: event => events.push(event) });
  assert.ok(events.some(event => event.event === 'card-offer' && event.asin === sale && event.couponPercent === 10));
  assert.ok(examined.has(sale));
  assert.equal(verified.has(sale), false);
});

test('only a measurable price reduction or an explicit percentage coupon qualifies', () => {
  const typical = variantObservation(productPage(sale, '89.74', 'Typical price: $121.09'), sale).offer;
  assert.equal(typical.referencePriceType, 'typical');
  assert.equal(typical.referencePrice, 121.09);
  assert.equal(Math.round(100 * (1 - typical.price / typical.referencePrice)), 26);
  assert.ok(hasDealSavings({ dealType: 'reference-price', price: 85, referencePrice: 120 }));
  assert.ok(hasDealSavings({ dealType: 'coupon', price: 85, couponPercent: 10 }));
  for (const offer of [
    { dealType: 'limited-time', price: 50.39 },
    { dealType: 'reference-price', price: 85, referencePrice: 85 },
    { dealType: 'coupon', price: 85, couponPercent: 0 },
    { dealType: 'coupon', couponPercent: 10 }
  ]) assert.equal(hasDealSavings(offer), false);
});

test('brand backfill uses an explicit catalog brand prefix and leaves unsupported names unresolved', async () => {
  const records = [
    { brand: 'Columbia', title: 'Boot' },
    { brand: 'Unspecified', title: "COLUMBIA Women's Snow Boot", dealType: 'reference-price' },
    { brand: 'Unspecified', title: 'Waterproof Winter Boots', dealType: 'reference-price' }
  ];
  await fillMissingBrands(records, async () => '');
  assert.deepEqual(records.map(p => p.brand), ['Columbia', 'Columbia', 'Unspecified']);
});
