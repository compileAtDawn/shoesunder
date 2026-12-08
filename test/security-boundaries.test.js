import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fetchRetailImage, fetchRetailPage, readRetailHtml, readRetailImage } from '../scripts/retailer-fetch.js';
import { publishDirectory } from '../scripts/publish-directory.js';
import { withFileLock } from '../scripts/with-file-lock.js';
import { resultCardSavings } from '../scripts/targeted-deals.js';

test('collectors restrict origins and redirects, and bound decoded bodies', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push([url, options.redirect]);
    return new Response('ok');
  });
  const page = 'https://www.amazon.com/s?k=shoes';
  const image = 'https://m.media-amazon.com/images/I/shoe.jpg';
  assert.equal(await readRetailHtml(await fetchRetailPage(page)), 'ok');
  await fetchRetailImage(image);
  assert.throws(() => fetchRetailPage('https://example.org/'));
  assert.throws(() => fetchRetailImage(page));
  assert.deepEqual(calls, [[page, 'error'], [image, 'error']]);
  await assert.rejects(readRetailHtml(new Response('small', { headers: { 'content-length': 20 * 1024 * 1024 } })), /size limit/);
  let cancelled = false;
  const piece = new Uint8Array(1024 * 1024);
  const body = new ReadableStream({
    pull(controller) { controller.enqueue(piece); },
    cancel() { cancelled = true; }
  });
  await assert.rejects(readRetailImage(new Response(body)), /size limit/);
  assert.equal(cancelled, true);
});

test('only product-specific price and coupon widgets establish a search offer', () => {
  const asin = 'B000000001';
  const title = '<div data-cy="title-recipe"><h2>Sample shoe with 15% coupon</h2></div>';
  const pricing = '<div data-cy="price-recipe"><div>List Price: $60.00</div></div>';
  const badge = '<span class="s-coupon-unclipped">Save 10% with coupon</span>';
  assert.equal(resultCardSavings(title, 40, asin), null);
  assert.equal(resultCardSavings(pricing + '<div>20% coupon</div>', 40, asin).couponPercent, undefined);
  assert.deepEqual(resultCardSavings(pricing + badge, 40, asin), { price: 40, dealType: 'reference-price', referencePrice: 60, couponPercent: 10 });
  assert.equal(resultCardSavings('<div data-asin="B000000002">' + badge + '</div>', 40, asin), null);
});

test('publishing preserves the previous build on copy failure or writer contention', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'shoesunder-release-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const source = join(dir, 'source'), destination = join(dir, 'dist');
  await mkdir(source);
  await writeFile(join(source, 'index.html'), 'first');
  await publishDirectory(source, destination);
  await writeFile(join(source, 'index.html'), 'second');
  await assert.rejects(publishDirectory(join(dir, 'missing'), destination), { code: 'ENOENT' });
  await withFileLock(destination, () => assert.rejects(publishDirectory(source, destination), { code: 'EBUSY' }));
  assert.equal(await readFile(join(destination, 'index.html'), 'utf8'), 'first');
  await publishDirectory(source, destination);
  assert.equal(await readFile(join(destination, 'index.html'), 'utf8'), 'second');
});

test('an unavailable SPA shell returns 503 and subsequent GET and HEAD requests succeed', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'shoesunder-origin-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const priorRoot = process.env.SHOESUNDER_STATIC_ROOT;
  process.env.SHOESUNDER_STATIC_ROOT = dir;
  let app;
  try {
    ({ app } = await import('../server.js'));
  } finally {
    if (priorRoot === undefined) delete process.env.SHOESUNDER_STATIC_ROOT;
    else process.env.SHOESUNDER_STATIC_ROOT = priorRoot;
  }
  await new Promise(done => app.listen(0, '127.0.0.1', done));
  t.after(() => new Promise(done => app.close(done)));
  const url = 'http://127.0.0.1:' + app.address().port + '/deals';
  assert.equal((await fetch(url)).status, 503);
  await writeFile(join(dir, 'index.html'), 'ready');
  const head = await fetch(url, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(head.headers.get('content-length'), '5');
  assert.equal(await head.text(), '');
  assert.equal(await (await fetch(url)).text(), 'ready');
});
