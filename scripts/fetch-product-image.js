import { fetchRetailPage, fetchRetailImage, readRetailHtml, readRetailImage } from './retailer-fetch.js';
import { writeFile } from 'node:fs/promises';
import { products } from '../public/catalog-source.js';
import { productImages } from '../public/catalog-images.js';

const asin = process.argv[2];
const product = products.find(item => item.asin === asin);
if (!product) throw new Error(`Unknown ASIN: ${asin}`);
const headers = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36', 'accept-language': 'en-US,en;q=0.9' };
const url = `https://www.amazon.com/dp/${asin}`;
const response = await fetchRetailPage(url, { headers, signal: AbortSignal.timeout(30000) });
if (!response.ok) throw new Error(`Product page HTTP ${response.status}`);
const html = await readRetailHtml(response);
const landing = /<img\b[^>]*\bid="landingImage"[^>]*>/i.exec(html)?.[0];
let imageUrl = /\bsrc="(https:\/\/m\.media-amazon\.com\/images\/I\/[^\"]+\.jpg)"/.exec(landing ?? '')?.[1]
  ?? /<meta\b[^>]*property="og:image"[^>]*content="([^"]+)"/i.exec(html)?.[1];
if (!imageUrl) {
  const search = await fetchRetailPage(`https://www.amazon.com/s?k=${asin}`, { headers, signal: AbortSignal.timeout(30000) });
  const searchHtml = await readRetailHtml(search);
  const cardStart = searchHtml.indexOf(`data-asin="${asin}"`);
  const card = cardStart < 0 ? '' : searchHtml.slice(cardStart, cardStart + 10000);
  const tag = /<img\b[^>]*\bclass="s-image"[^>]*>/i.exec(card)?.[0];
  imageUrl = /\bsrc="(https:\/\/m\.media-amazon\.com\/images\/I\/[^\"]+\.jpg)"/.exec(tag ?? '')?.[1];
}
if (!imageUrl?.startsWith('https://m.media-amazon.com/images/I/')) throw new Error('No matching product image found');
const imageResponse = await fetchRetailImage(imageUrl.replaceAll('&amp;', '&'), { signal: AbortSignal.timeout(30000) });
const bytes = await readRetailImage(imageResponse);
if (!imageResponse.ok || !imageResponse.headers.get('content-type')?.startsWith('image/jpeg') || bytes.length < 2000 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('Invalid JPEG image');
await writeFile(`public/assets/products/${asin}.jpg`, bytes);
productImages[asin] = `/assets/products/${asin}.jpg`;
await writeFile('public/catalog-images.js', `// Product images matched to ASINs on Amazon search result cards or product pages.\nexport const productImages = ${JSON.stringify(productImages, null, 2)};\n`);
console.log(`Saved ${asin}: ${bytes.length} bytes`);
