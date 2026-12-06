import { cp, mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { categories, products } from '../public/catalog.js';
import { products as sourceProducts } from '../public/catalog-source.js';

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
  if (productUrl?.pathname !== `/dp/${source.asin}` || sourceUrl?.pathname !== '/s' || !sourceUrl.searchParams.get('k')) {
    throw new Error(`Source record ${index} has an invalid Amazon link`);
  }
  const slug = source.asin.toLowerCase();
  if (product.asin !== source.asin || product.slug !== slug || slugs.has(product.slug)) {
    throw new Error(`Mapped product ${index} has an invalid or duplicate ASIN slug`);
  }
  slugs.add(product.slug);
  if (product.brand !== source.brand || product.title !== source.title ||
      product.name !== `${source.brand} ${source.title}` ||
      product.productUrl !== source.productUrl || product.sourceUrl !== source.sourceUrl ||
      product.observedDate !== source.observedDate) {
    throw new Error(`Mapped product ${index} does not preserve source fields`);
  }
  if (source.price != null && (!Number.isFinite(source.price) || source.price <= 0)) {
    throw new Error(`Source record ${index} has an invalid price`);
  }
  if (product.price !== (source.price ?? null)) {
    throw new Error(`Mapped product ${index} does not preserve source price`);
  }
}
const dist = resolve('dist');
await rm(dist, { recursive: true, force: true });
await mkdir(dist);
await cp(resolve('public'), dist, { recursive: true });
console.log(`Built ${products.length} catalog products in dist/`);
