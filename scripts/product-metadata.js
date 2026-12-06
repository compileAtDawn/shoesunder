import { materialsInText } from '../public/materials.js';

function jsonValueAfter(html, key) {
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
