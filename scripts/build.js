import { cp, mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { products } from '../public/catalog.js';

if (products.length < 16 || products.length > 20 || new Set(products.map(p => p.slug)).size !== products.length) throw new Error('Catalog must contain 16–20 unique shoes');
if (products.some(p => !p.name || !p.category || !Number.isFinite(p.price) || !p.image)) throw new Error('Incomplete product');
const dist = resolve('dist');
await rm(dist, { recursive: true, force: true });
await mkdir(dist);
await cp(resolve('public'), dist, { recursive: true });
console.log(`Built ${products.length} demo products in dist/`);
