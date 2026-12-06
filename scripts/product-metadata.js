import { materialsInText } from '../public/materials.js';
import { plainText } from './collect-amazon.js';

export function matchesProductPage(html, asin) {
  const selected = /"currentAsin"\s*:\s*"([A-Z0-9]{10})"/.exec(html)?.[1];
  const buyBox = /<input\b(?=[^>]*\bid="ASIN")(?=[^>]*\bvalue="([A-Z0-9]{10})")[^>]*>/i.exec(html)?.[1];
  return Boolean(selected || buyBox) && (!selected || selected === asin) && (!buyBox || buyBox === asin);
}

export function productPageBrand(html, asin) {
  if (!matchesProductPage(html, asin)) return null;
  const detail = /<th\b[^>]*class="[^"]*\bprodDetSectionEntry\b[^"]*"[^>]*>\s*Brand\s*<\/th>\s*<td\b[^>]*>([\s\S]*?)<\/td>/i.exec(html);
  if (detail && plainText(detail[1])) return plainText(detail[1]);
  const byline = /<a\b[^>]*\sid="(?:bylineInfo|visitStoreDesktopUrl)"[^>]*>([\s\S]*?)<\/a>/i.exec(html);
  return /^(?:Visit the (.+) Store|Brand:\s*(.+))$/i.exec(plainText(byline?.[1] ?? ''))?.slice(1).find(Boolean)?.trim() ?? null;
}

export async function fillMissingBrands(products, loadPage, { includeArchived = false } = {}) {
  const canonical = new Map(products.filter(p => p.brand !== 'Unspecified').map(p => [p.brand.toLowerCase(), p.brand]));
  const known = [...canonical.keys()].sort((a, b) => b.length - a.length);
  const missing = products.filter(p => p.brand === 'Unspecified' && (p.dealType || includeArchived));
  let resolved = 0;
  let unavailable = 0;
  for (let i = 0; i < missing.length; i += 3) {
    await Promise.all(missing.slice(i, i + 3).map(async product => {
      // An observed brand followed by an audience label is an explicit title
      // prefix, including for short names such as On or Lee.
      const title = product.title.toLowerCase();
      const prefix = known.find(key => title.startsWith(key + ' ') &&
        /^(?:men|women|unisex|kids?|boys?|girls?|toddler|youth)(?:['’]?s)?\b/.test(title.slice(key.length + 1)));
      let brand = canonical.get(prefix);
      if (!brand) {
        try {
          const html = await loadPage(product.productUrl, { allowMissing: true });
          brand = productPageBrand(html, product.asin);
        } catch { unavailable++; }
      }
      if (!brand) return;
      const key = brand.toLowerCase();
      if (!canonical.has(key)) canonical.set(key, brand);
      product.brand = canonical.get(key);
      resolved++;
    }));
  }
  console.log('Resolved ' + resolved + ' of ' + missing.length + ' missing brands (' + unavailable + ' failed requests)');
}

export function jsonValueAfter(html, key) {
  const marker = `"${key}"`;
  let from = 0;
  while (true) {
    const at = html.indexOf(marker, from);
    if (at < 0) return null;
    from = at + marker.length;
    let start = from;
    while (/\s/.test(html[start])) start++;
    if (html[start++] !== ':') continue;
    while (/\s/.test(html[start])) start++;
    if (html[start] !== '{' && html[start] !== '[') continue;
    const stack = [];
    let quoted = false;
    let escaped = false;
    for (let i = start; i < html.length; i++) {
      const char = html[i];
      if (quoted) {
        if (escaped) escaped = false;
        else if (char === '\\') escaped = true;
        else if (char === '"') quoted = false;
      } else if (char === '"') quoted = true;
      else if (char === '{' || char === '[') stack.push(char);
      else if (char === '}' || char === ']') {
        if (stack.pop() !== (char === '}' ? '{' : '[')) break;
        if (!stack.length) {
          try { return JSON.parse(html.slice(start, i + 1)); }
          catch { break; }
        }
      }
    }
  }
}

export function parseProductMetadata(html, asin, title = '') {
  const dimensions = jsonValueAfter(html, 'sortedDimValuesForAllDims') ?? {};
  const sizeOptions = dimensions.size_name ?? dimensions.size ?? [];
  const sizes = [...new Set(sizeOptions
    .filter(option => ['AVAILABLE', 'SELECTED'].includes(option.dimensionValueState))
    .map(option => option.dimensionValueDisplayText?.trim())
    .filter(Boolean))];
  const colorOptions = dimensions.color_name ?? dimensions.color ?? [];
  const selectedColor = colorOptions.find(option => option.dimensionValueState === 'SELECTED')?.dimensionValueDisplayText?.trim();
  const dimensionValues = jsonValueAfter(html, 'dimensionValuesDisplayData');
  const valueOrder = jsonValueAfter(html, 'dimensions');
  const colorIndex = Array.isArray(valueOrder) ? valueOrder.findIndex(value => /color/i.test(value)) : -1;
  const color = selectedColor || (colorIndex >= 0 ? dimensionValues?.[asin]?.[colorIndex] : null) || null;
  const description = /<h3[^>]*>\s*More about this product\s*<\/h3>[\s\S]{0,600}?<span[^>]*>([\s\S]*?)<\/span>/i.exec(html)?.[1]
    ?.replace(/<[^>]*>/g, ' ').replace(/&[^;]+;/g, ' ') ?? '';
  const materials = materialsInText(`${title} ${description}`);
  return { sizes, color, materials };
}
