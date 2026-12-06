const patterns = [
  ['Leather', /\b(?:genuine|full.grain|faux|vegan)?\s*leather\b/i],
  ['Suede', /\bsuede\b/i],
  ['Canvas', /\bcanvas\b/i],
  ['Mesh', /\bmesh\b/i],
  ['Knit', /\bknit(?:ted)?\b/i],
  ['Rubber', /\brubber\b/i],
  ['Synthetic', /\bsynthetic\b/i],
  ['Textile', /\btextile\b/i],
  ['Foam', /\bfoam\b/i],
  ['EVA', /\bEVA\b/]
];

export const materialTypes = patterns.map(([name]) => name);
export const materialsInText = text => patterns.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
