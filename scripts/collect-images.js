import { mkdir, stat, writeFile } from 'node:fs/promises';
import { products } from '../public/catalog-source.js';
import { productImages as previousImages } from '../public/catalog-images.js';

const agent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36';
const retained = new Set();
for (const product of products) {
  if (!previousImages[product.asin]) continue;
  try {
    if ((await stat(`public/assets/products/${product.asin}.jpg`)).size >= 2000) retained.add(product.asin);
  } catch { /* Fetch missing files again. */ }
}
const needed = products.filter(product => product.dealType && !retained.has(product.asin));
const byPage = Map.groupBy(needed, product => product.sourceUrl);
const images = {};
await mkdir('public/assets/products', { recursive: true });

for (const [url, pageProducts] of byPage) {
  const response = await fetch(url, { headers: { 'user-agent': agent, 'accept-language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const html = await response.text();
  const tags = [...html.matchAll(/<div\b[^>]*\bdata-component-type="s-search-result"[^>]*>/g)];
  const wanted = new Set(pageProducts.map(product => product.asin));
  for (let index = 0; index < tags.length; index++) {
    const asin = /\bdata-asin="([A-Z0-9]{10})"/.exec(tags[index][0])?.[1];
    if (!wanted.has(asin)) continue;
    const card = html.slice(tags[index].index, tags[index + 1]?.index ?? html.length);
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
for (let i = 0; i < missing.length; i += 5) {
  await Promise.all(missing.slice(i, i + 5).map(async product => {
    try {
      const response = await fetch(product.productUrl, { headers: { 'user-agent': agent, 'accept-language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(30000) });
      if (!response.ok) return;
      const html = await response.text();
      const tag = /<img\b[^>]*\bid="landingImage"[^>]*>/i.exec(html)?.[0];
      const src = /\bsrc="(https:\/\/m\.media-amazon\.com\/images\/I\/[^\"]+\.jpg)"/.exec(tag ?? '')?.[1];
      if (src) images[product.asin] = { url: src.replaceAll('&amp;', '&'), sourceUrl: product.productUrl };
    } catch { /* Keep the neutral fallback when a page cannot be verified. */ }
  }));
}
console.log(`Product pages: ${missing.filter(p => images[p.asin]).length} of ${missing.length} remaining images`);

let saved = 0;
const savedAsins = new Set();
const entries = Object.entries(images);
for (let i = 0; i < entries.length; i += 8) {
  await Promise.all(entries.slice(i, i + 8).map(async ([asin, image]) => {
    const response = await fetch(image.url, { signal: AbortSignal.timeout(30000) });
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/jpeg')) return;
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length < 2000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return;
    await writeFile(`public/assets/products/${asin}.jpg`, bytes);
    savedAsins.add(asin);
    saved++;
  }));
}
const mapped = Object.fromEntries([...retained, ...savedAsins].map(asin => [asin, `/assets/products/${asin}.jpg`]));
await writeFile('public/catalog-images.js', `// Product images matched to ASINs on Amazon search result cards.\nexport const productImages = ${JSON.stringify(mapped, null, 2)};\n`);
console.log(`Saved ${saved} new images; ${Object.keys(mapped).length} of ${products.length} products mapped`);
