import { fetchRetailPage, readRetailHtml } from './retailer-fetch.js';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { products } from '../public/catalog-source.js';
import { productImages } from '../public/catalog-images.js';
import { parseProductMetadata } from './product-metadata.js';

const path = new URL('../public/catalog-metadata.js', import.meta.url);
const temporaryPath = new URL('../public/catalog-metadata.js.tmp', import.meta.url);
let previous = {};
try {
  const file = await readFile(path, 'utf8');
  previous = JSON.parse(file.slice(file.indexOf('=') + 1).trim().replace(/;$/, ''));
} catch { /* Start a new collection. */ }
const metadata = { ...previous };
const refresh = process.argv.includes('--refresh');
const candidates = products.filter(product => product.dealType && productImages[product.asin] && (refresh || !metadata[product.asin]));
const limit = Number(process.argv[2]) || candidates.length;
const selected = candidates.slice(0, limit);
const slow = process.argv.includes('--slow');
const batchSize = slow ? 1 : 3;
const headers = {
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
  'accept-language': 'en-US,en;q=0.9'
};
const save = async () => {
  await writeFile(temporaryPath, `// Product-page variant data observed on Amazon. Availability can change.\nexport const productMetadata = ${JSON.stringify(metadata, null, 2)};\n`);
  await rename(temporaryPath, path);
};
let fetched = 0, unavailable = 0;
for (let index = 0; index < selected.length; index += batchSize) {
  await Promise.all(selected.slice(index, index + batchSize).map(async product => {
    try {
      const response = await fetchRetailPage(product.productUrl, { headers, signal: AbortSignal.timeout(25000) });
      if (!response.ok) { await response.body?.cancel(); unavailable++; return; }
      const html = await readRetailHtml(response);
      if (!html.includes(product.asin) || /Enter the characters you see below/i.test(html)) { unavailable++; return; }
      const result = parseProductMetadata(html, product.asin, product.title);
      if (!result.sizes.length && !result.color) { unavailable++; return; }
      metadata[product.asin] = { ...result, observedDate: new Date().toISOString().slice(0, 10) };
      fetched++;
    } catch { unavailable++; }
  }));
  if (index % 24 === 0 || index + batchSize >= selected.length) {
    await save();
    console.log(`${Math.min(index + batchSize, selected.length)}/${selected.length} checked; ${fetched} captured; ${unavailable} unavailable`);
  }
  if (index + batchSize < selected.length) await new Promise(resolve => setTimeout(resolve, slow ? 1200 : 250));
}
await save();
console.log(`Total metadata records: ${Object.keys(metadata).length}`);
