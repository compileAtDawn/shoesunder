import { cp, mkdir, rm, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { audiences, categories, products, hasDealSavings } from '../public/catalog.js';
import { products as sourceProducts } from '../public/catalog-source.js';
import { displayBrandName, productName } from '../public/product-name.js';
import { isBrowsePage } from './search-pages.js';
import { writeInformationPages } from './information-pages.js';

const amazonUrl = value => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && ['amazon.com', 'www.amazon.com'].includes(url.hostname) &&
      !url.username && !url.password && !url.port ? url : null;
  } catch {
    return null;
  }
};

if (products.length < 300 || products.length !== sourceProducts.length) {
  throw new Error('Catalog must map at least 300 source records');
}

const asins = new Set();
const slugs = new Set();
for (const [index, source] of sourceProducts.entries()) {
  const product = products[index];
  const required = ['asin', 'brand', 'title', 'category', 'productUrl', 'sourceUrl', 'observedDate'];
  if (required.some(field => typeof source[field] !== 'string' || !source[field].trim())) {
    throw new Error(`Source record ${index} is missing a required field`);
  }
  if (!/^[A-Z0-9]{10}$/.test(source.asin) || asins.has(source.asin)) {
    throw new Error(`Source record ${index} has an invalid or duplicate ASIN`);
  }
  asins.add(source.asin);
  if (!categories.includes(source.category) || product.category !== source.category) {
    throw new Error(`Source record ${index} has an invalid category`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(source.observedDate)) {
    throw new Error(`Source record ${index} has an invalid observation date`);
  }
  const productUrl = amazonUrl(source.productUrl);
  const sourceUrl = amazonUrl(source.sourceUrl);
  const searchSource = sourceUrl && /^\/s(?:\/ref=[^/]*)?$/.test(sourceUrl.pathname) &&
    ['k', 'i', 'rh'].some(key => sourceUrl.searchParams.get(key));
  if (productUrl?.pathname !== `/dp/${source.asin}` || !sourceUrl || !(searchSource || isBrowsePage(sourceUrl) || sourceUrl.pathname === productUrl.pathname)) {
    throw new Error(`Source record ${index} has an invalid Amazon link`);
  }
  const slug = source.asin.toLowerCase();
  if (product.asin !== source.asin || product.slug !== slug || slugs.has(product.slug)) {
    throw new Error(`Mapped product ${index} has an invalid or duplicate ASIN slug`);
  }
  slugs.add(product.slug);
  if (product.brand !== displayBrandName(source.brand, source.title) || product.title !== source.title ||
      product.productUrl !== source.productUrl || product.sourceUrl !== source.sourceUrl ||
      product.observedDate !== source.observedDate) {
    throw new Error(`Mapped product ${index} does not preserve source fields`);
  }
  if (!product.name.trim() || product.name !== productName(source)) {
    throw new Error(`Mapped product ${source.asin} has an invalid display name`);
  }
  if (source.price != null && (!Number.isFinite(source.price) || source.price <= 0)) {
    throw new Error(`Source record ${index} has an invalid price`);
  }
  if (product.price !== (source.price ?? null)) {
    throw new Error(`Mapped product ${index} does not preserve source price`);
  }
  if (source.dealType && source.dealType !== 'limited-time') {
    if (!hasDealSavings(source) || !product.deal) {
      throw new Error(`Source record ${index} has invalid offer evidence`);
    }
    if (source.referencePrice != null && (!(source.referencePrice > source.price) || product.discountPercent !== Math.round((1 - source.price / source.referencePrice) * 100))) {
      throw new Error(`Source record ${index} has an invalid discount percentage`);
    }
  }
  if (!audiences.includes(product.audience)) throw new Error(`Source record ${index} has invalid audience metadata`);
  if (product.image) {
    if (product.image !== `/assets/products/${source.asin}.jpg`) throw new Error(`Mapped product ${index} has an invalid image path`);
    if ((await stat(resolve('public', product.image.slice(1)))).size < 2000) throw new Error(`Mapped product ${index} has an invalid image`);
  }
}
const dist = resolve('dist');
await writeInformationPages(resolve('public'));
await rm(dist, { recursive: true, force: true });
await mkdir(dist);
await cp(resolve('public'), dist, { recursive: true });
console.log(`Built ${products.length} catalog products in dist/`);
