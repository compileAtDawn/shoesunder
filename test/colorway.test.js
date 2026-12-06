import test from 'node:test';
import assert from 'node:assert/strict';
import { colorSwatches, colorwaySwatch } from '../public/colorway.js';

test('colorways split distinct colors evenly, including repeated and hyphenated listings', () => {
  assert.equal(colorwaySwatch('(001) Black/Black/Black').background, colorSwatches.Black);
  assert.equal(colorwaySwatch('Grey/Gray').background, colorSwatches.Gray);
  assert.equal(colorwaySwatch('Black/Black-white').background,
    `conic-gradient(${colorSwatches.Black} 0% 50%, ${colorSwatches.White} 50% 100%)`);
  const four = colorwaySwatch('White | Navy, Red / Gold Metallic');
  assert.equal(four.split, true);
  assert.equal(four.hasUnmapped, false);
  assert.match(four.background, / 0% 25%, .+ 25% 50%, .+ 50% 75%, .+ 75% 100%\)$/);
});

test('missing color, unrecognized shade, and mixed print are distinguishable', () => {
  assert.equal(colorwaySwatch(null), null);
  const unknown = colorwaySwatch('Mickey');
  assert.equal(unknown.hasUnmapped, true);
  assert.equal(unknown.split, false);
  const mixed = colorwaySwatch('Bone/Multi');
  assert.equal(mixed.hasUnmapped, true);
  assert.equal(mixed.split, true);
  assert.match(mixed.background, /transparent 50% 100%/);
});

test('Ghost Trail shades resolve individually and an unknown name does not add a false slice', () => {
  const ghost = colorwaySwatch('Coconut/Chateau/Rose');
  assert.equal(ghost.hasUnmapped, false);
  assert.equal(ghost.split, true);
  const shades = ghost.background.match(/#[a-f0-9]{6}/g);
  assert.equal(new Set(shades).size, 3);
  assert.equal(colorwaySwatch('Navy/Custom Shade').background, colorwaySwatch('Navy').background);
});
