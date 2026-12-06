import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../server.js';
import { products } from '../public/catalog.js';

const priced = products.find(product => product.asin === 'B0C2JZMCPC');
const unknown = products.find(product => product.price === null);
const running = products.find(product => product.category === 'Running');
const under25 = products.find(product => product.price !== null && product.price < 25);

test('server serves direct catalog and product routes, assets and 404s', async () => {
  await new Promise(resolve=>app.listen(0,resolve));
  const base=`http://127.0.0.1:${app.address().port}`;
  try {
    for (const path of ['/','/25','/deals','/category/running',`/shoe/${priced.slug}`,`/shoe/${unknown.slug}`]) {
      const response=await fetch(base+path);
      assert.equal(response.status,200,path);
      assert.match(response.headers.get('content-type'),/text\/html/,path);
      const html = await response.text();
      assert.match(html,/ShoesUnder/,path);
      assert.match(html,/<script type="module" src="\/app.js"><\/script>/,path);
    }
    const svg=await fetch(base+'/assets/shoe-01.svg');
    assert.equal(svg.status,200);
    assert.match(svg.headers.get('content-type'),/image\/svg\+xml/);
    assert.equal((await fetch(base+'/missing')).status,404);
    assert.equal((await fetch(base+'/../package.json')).status,404);
  } finally { await new Promise(resolve=>app.close(resolve)); }
});

test('direct routes render catalog filters, observed prices, Amazon links, unknown prices and safe back links', async () => {
  const saved = new Map(['document', 'window', 'location'].map(key =>
    [key, { exists: Object.hasOwn(globalThis, key), value: globalThis[key] }]));
  const elements = new Map();
  const listeners = new Map();
  globalThis.document = {
    title: '',
    querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector, {
        innerHTML: '', hidden: false, addEventListener() {}, setAttribute() {}
      });
      return elements.get(selector);
    },
    addEventListener() {}
  };
  globalThis.window = { addEventListener(type, listener) { listeners.set(type, listener); } };
  globalThis.location = new URL(`http://localhost/shoe/${priced.slug}`);
  try {
    await import('../public/app.js');
    const rendered = path => {
      globalThis.location = new URL(path, 'http://localhost');
      listeners.get('popstate')();
      return elements.get('#app').innerHTML;
    };
    const backLinks = html => [
      html.match(/<div class="breadcrumbs"><a href="([^"]+)" data-link>Shop<\/a>/)?.[1],
      html.match(/<a class="button dark-button" href="([^"]+)" data-link>← Back to shoes<\/a>/)?.[1]
    ];
    const assertLocalBackLinks = (html, expected) => {
      const links = backLinks(html);
      assert.deepEqual(links, [expected, expected]);
      for (const href of links) assert.equal(new URL(href, location.origin).origin, location.origin);
    };

    assert.match(priced.slug, /^b0[a-z0-9]{8}$/);
    const detail = elements.get('#app').innerHTML;
    assert.match(detail, new RegExp(priced.asin));
    assert.equal(priced.observedDate, '2026-12-05');
    assert.ok(detail.includes(`<div class="detail-price"><strong>$${priced.price}</strong><span>Observed on 2026-12-05</span></div>`));
    assert.equal(priced.productUrl, `https://www.amazon.com/dp/${priced.asin}`);
    assert.ok(detail.includes(`href="${priced.productUrl}" target="_blank" rel="noopener noreferrer"`));
    assert.match(detail, /View on Amazon/);

    const escapedDetail = rendered(`/shoe/${priced.slug}?from=${encodeURIComponent('/\\evil.example')}`);
    assertLocalBackLinks(escapedDetail, '/');

    const doubleSlashDetail = rendered(`/shoe/${priced.slug}?from=${encodeURIComponent('http://localhost//evil.example/')}`);
    assertLocalBackLinks(doubleSlashDetail, '/');

    const filteredReturn = '/category/running?sort=price-asc';
    const filteredDetail = rendered(`/shoe/${priced.slug}?from=${encodeURIComponent(filteredReturn)}`);
    assertLocalBackLinks(filteredDetail, filteredReturn);

    const unknownDetail = rendered(`/shoe/${unknown.slug}`);
    assert.match(unknown.slug, /^b0[a-z0-9]{8}$/);
    assert.match(unknownDetail, new RegExp(unknown.asin));
    assert.match(unknownDetail, /<div class="detail-price"><strong>Price unavailable<\/strong><\/div>/);
    assert.doesNotMatch(unknownDetail.match(/<div class="detail-price">[\s\S]*?<\/div>/)[0], /\$\d/);
    assert.equal(unknown.productUrl, `https://www.amazon.com/dp/${unknown.asin}`);
    assert.ok(unknownDetail.includes(`href="${unknown.productUrl}"`));

    const category = rendered('/category/running');
    assert.match(category, /<h2>Running shoes/);
    assert.ok(category.includes(`/shoe/${running.slug}?from=`));

    const budget = rendered('/25');
    assert.match(budget, /<h2>Shoes observed under \$25/);
    assert.ok(budget.includes(`/shoe/${under25.slug}?from=`));
    assert.ok(!budget.includes(`/shoe/${priced.slug}?from=`));

    const deals = rendered('/deals');
    assert.match(deals, /No verified deals are available/);
    assert.match(deals, /<h3>No verified deals<\/h3>/);
    assert.doesNotMatch(deals, /class="product-card"/);
  } finally {
    for (const [key, original] of saved) {
      if (original.exists) globalThis[key] = original.value;
      else delete globalThis[key];
    }
  }
});
