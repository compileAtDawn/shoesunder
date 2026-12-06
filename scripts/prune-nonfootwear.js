import { writeFile } from 'node:fs/promises';
import { products } from '../public/catalog-source.js';

const accessory = /\b(shoe\s*(?:laces?|racks?|organizers?|boxes?|horns?|cleaners?|polish|bags?|charms?|covers?|trees?|stretchers?|shapers?|inserts?|dryers?)|boot\s*dryers?|fracture\s*boots?|cam\s*walker|massagers?|compression\s*recovery\s*boots?|shoelaces?|insoles?|socks?|orthotics?|cleaning|storage|accessories|jibbitz|blu[ -]?ray|dvd|movie|film|soundtrack|video game|book)\b/i;
const kept = products.filter(product => !accessory.test(product.title));
await writeFile(new URL('../public/catalog-source.js', import.meta.url),
  `// Amazon search observations collected through ${new Date().toISOString().slice(0, 10)} UTC.\nexport const products = ${JSON.stringify(kept, null, 2)};\n`);
console.log(`Removed ${products.length - kept.length} accessory records`);
