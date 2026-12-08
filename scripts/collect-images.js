import { fetchRetailPage, fetchRetailImage, readRetailHtml, readRetailImage } from './retailer-fetch.js';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { products as existing } from '../public/catalog-source.js';
import { productImages as previousImages } from '../public/catalog-images.js';
import { matchesProductPage } from './product-metadata.js';
import { resultCardHtml } from './search-pages.js';

const agent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36';

async function readImagePage(url) {
  const response = await fetchRetailPage(url, { headers: { 'user-agent': agent, 'accept-language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(30000) });
  if (!response.ok) {
    await response.body?.cancel();
    throw Object.assign(new Error('HTTP ' + response.status), { stopCollection: [401, 403, 429].includes(response.status) });
  }
  return readRetailHtml(response);
}

async function saveFile(path, data) {
  const temp = path + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temp, data, { flag: 'wx' });
    await rename(temp, path);
  } finally { await rm(temp, { force: true }); }
}

export async function collectImages(products, { requested, loadPage = readImagePage } = {}) {
  const retained = new Set();
  for (const product of products) {
    if (!previousImages[product.asin]) continue;
    try {
      if ((await stat(`public/assets/products/${product.asin}.jpg`)).size >= 2000) retained.add(product.asin);
    } catch { /* Fetch missing files again. */ }
  }
  if (requested) {
    const known = new Set(products.map(p => p.asin));
    for (const asin of requested) if (!known.has(asin)) throw new Error('Unknown image ASIN: ' + asin);
  }
  const needed = products.filter(product => product.dealType && !retained.has(product.asin) && (!requested || requested.has(product.asin)));
  const images = Object.fromEntries(needed
    .filter(product => /^https:\/\/m\.media-amazon\.com\/images\/I\/[^?#]+\.jpg$/.test(product.imageUrl ?? ''))
    .map(product => [product.asin, { url: product.imageUrl, sourceUrl: product.productUrl }]));
  const byPage = new Map();
  for (const product of needed) {
    if (images[product.asin] || product.sourceUrl === product.productUrl) continue;
    if (!byPage.has(product.sourceUrl)) byPage.set(product.sourceUrl, []);
    byPage.get(product.sourceUrl).push(product);
  }
  await mkdir('public/assets/products', { recursive: true });

  for (const [url, pageProducts] of byPage) {
    if (!loadPage) break;
    let html;
    try { html = await loadPage(url); }
    catch (error) {
      console.log('Image source unavailable: ' + error.message);
      if (error.stopCollection) { loadPage = null; break; }
      continue;
    }
    const tags = [...html.matchAll(/<div\b[^>]*\bdata-component-type="s-search-result"[^>]*>/g)];
    const wanted = new Set(pageProducts.map(product => product.asin));
    for (let index = 0; index < tags.length; index++) {
      const asin = /\bdata-asin="([A-Z0-9]{10})"/.exec(tags[index][0])?.[1];
      if (!wanted.has(asin)) continue;
      const card = resultCardHtml(html, tags[index]);
      const tag = /<img\b[^>]*\bclass="s-image"[^>]*>/i.exec(card)?.[0];
      const srcset = /\bsrcset="([^"]+)"/.exec(tag ?? '')?.[1];
      const src = srcset?.match(/https:\/\/m\.media-amazon\.com\/images\/I\/[^\s,]+_AC_UL640_QL65_\.jpg/)?.[0]
        ?? /\bsrc="(https:\/\/m\.media-amazon\.com\/images\/I\/[^\"]+\.jpg)"/.exec(tag ?? '')?.[1];
      if (!src) continue;
      images[asin] = { url: src.replaceAll('&amp;', '&'), sourceUrl: url };
    }
    console.log(`${url}: ${pageProducts.length} records, ${pageProducts.filter(p => images[p.asin]).length} images`);
  }

  const missing = needed.filter(product => !images[product.asin]);
  for (let i = 0; loadPage && i < missing.length; i += 5) {
    await Promise.all(missing.slice(i, i + 5).map(async product => {
      try {
        const html = await loadPage(product.productUrl, { allowMissing: true });
        if (!matchesProductPage(html, product.asin)) return;
        const tag = /<img\b[^>]*\bid="landingImage"[^>]*>/i.exec(html)?.[0];
        const src = /\bsrc="(https:\/\/m\.media-amazon\.com\/images\/I\/[^\"]+\.jpg)"/.exec(tag ?? '')?.[1];
        if (src) images[product.asin] = { url: src.replaceAll('&amp;', '&'), sourceUrl: product.productUrl };
      } catch (error) { if (error.stopCollection) loadPage = null; }
    }));
  }
  console.log(`Product pages: ${missing.filter(p => images[p.asin]).length} of ${missing.length} remaining images`);

  const savedAsins = new Set();
  const entries = Object.entries(images);
  for (let i = 0; i < entries.length; i += 8) {
    await Promise.all(entries.slice(i, i + 8).map(async ([asin, image]) => {
      let bytes;
      try {
        // Amazon can serve a WebP rendition even when the asset URL ends in .jpg.
        const jpegUrl = image.url.replace(/_FMwebp_(?=\.jpg$)/i, '_');
        const response = await fetchRetailImage(jpegUrl, { signal: AbortSignal.timeout(30000) });
        if (!response.ok || !response.headers.get('content-type')?.startsWith('image/jpeg')) {
          await response.body?.cancel();
          return;
        }
        bytes = await readRetailImage(response);
      } catch { return; }
      if (bytes.length < 2000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return;
      await saveFile(`public/assets/products/${asin}.jpg`, bytes);
      savedAsins.add(asin);
    }));
  }
  const mapped = Object.fromEntries([...retained, ...savedAsins].map(asin => [asin, `/assets/products/${asin}.jpg`]));
  if (savedAsins.size || Object.keys(mapped).length !== Object.keys(previousImages).length) {
    await saveFile('public/catalog-images.js', `// Product images matched to Amazon ASINs.\nexport const productImages = ${JSON.stringify(mapped, null, 2)};\n`);
  }
  console.log(`Saved ${savedAsins.size} new images; ${Object.keys(mapped).length} of ${products.length} products mapped`);
  return needed.filter(p => !mapped[p.asin]).map(p => p.asin);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const asins = process.argv.slice(2);
  await collectImages(existing, { requested: asins.length ? new Set(asins) : undefined });
}
