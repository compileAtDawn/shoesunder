import test from 'node:test';
import assert from 'node:assert/strict';
import { parseProductMetadata } from '../scripts/product-metadata.js';

test('product metadata uses available variants and product description', () => {
  const html = `"sortedDimValuesForAllDims":{"size_name":[
    {"dimensionValueDisplayText":"7","dimensionValueState":"AVAILABLE"},
    {"dimensionValueDisplayText":"8","dimensionValueState":"UNAVAILABLE"},
    {"dimensionValueDisplayText":"9","dimensionValueState":"SELECTED"}],
    "color_name":[{"dimensionValueDisplayText":"White/Green","dimensionValueState":"SELECTED"}]}
    <h3>More about this product</h3><div><span>Leather and textile upper with rubber sole.</span>`;
  assert.deepEqual(parseProductMetadata(html, 'B000000000', 'Sneaker'), {
    sizes: ['7', '9'], color: 'White/Green', materials: ['Leather', 'Rubber', 'Textile']
  });
});
