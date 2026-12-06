import { writeFile } from 'node:fs/promises';
import { products } from '../public/catalog-source.js';
import { audienceFromTitle } from '../public/catalog.js';

for (const product of products) product.audience = audienceFromTitle(product.title);
const date = new Date().toISOString().slice(0, 10);
await writeFile(new URL('../public/catalog-source.js', import.meta.url),
  `// Amazon search observations collected through ${date} UTC.\nexport const products = ${JSON.stringify(products, null, 2)};\n`);
console.log(`Normalized audience metadata for ${products.length} records`);
