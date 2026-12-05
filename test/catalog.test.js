import test from 'node:test';
import assert from 'node:assert/strict';
import { products, readState, filterProducts, stateUrl } from '../public/catalog.js';

const state = url => readState(new URL(url,'http://localhost'));

test('catalog has 18 unique illustrated demo shoes across all categories', () => {
  assert.equal(products.length,18);
  assert.equal(new Set(products.map(p=>p.slug)).size,18);
  assert.equal(new Set(products.map(p=>p.category)).size,5);
  assert.ok(products.every(p=>p.was>p.price && p.image.endsWith('.svg')));
  assert.equal(products.filter(p=>p.deal).length,7);
});

test('budget paths use strict under limits and can combine with category', () => {
  assert.deepEqual(filterProducts(state('/10')).map(p=>p.slug),['canvas-low','weekend-slide']);
  assert.deepEqual(filterProducts(state('/25?category=running')).map(p=>p.slug),['daybreak-knit']);
  assert.ok(filterProducts(state('/150')).every(p=>p.price<150));
});

test('search, category, deals and sort round trip through URL state', () => {
  const original={budget:50,category:'Sneakers',deals:true,query:'court',sort:'price-desc'};
  const url=stateUrl(original);
  assert.equal(url,'/50?category=sneakers&deals=1&q=court&sort=price-desc');
  assert.deepEqual(state(url),{path:'/50',...original});
  assert.deepEqual(filterProducts(state(url)).map(p=>p.slug),['court-classic']);
  assert.deepEqual(filterProducts(state('/category/sneakers?sort=price-desc')).map(p=>p.slug),['arc-court','retro-court','court-classic','canvas-low']);
});

test('direct category and deal links resolve filter state', () => {
  assert.equal(state('/category/outdoor').category,'Outdoor');
  assert.equal(state('/deals').deals,true);
  assert.deepEqual(filterProducts(state('/?q=never-found')),[]);
});
