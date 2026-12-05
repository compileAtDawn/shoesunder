import { mkdir, writeFile } from 'node:fs/promises';
import { products } from '../public/catalog.js';

const palettes = [
  ['#e5d8c4','#faf6ec','#ac9172'],['#f5ad91','#ffd6b8','#d78069'],['#b5cdb9','#e0e8ce','#638779'],
  ['#e7c768','#fff3c9','#b7984b'],['#9cbdd0','#dcecf2','#688da8'],['#d2b7dc','#f1e3f0','#9379aa'],
  ['#7b987d','#d5dfbb','#4f7157'],['#f29480','#fcd2ae','#c96b5f'],['#d9c6a6','#f6efdf','#a68d6a'],
  ['#9ec7b3','#e2efdb','#609b80'],['#b97555','#e9b48c','#855b4b'],['#5d80b8','#c9d9ed','#3b5e98'],
  ['#b8a5d2','#e9dff3','#8b71ac'],['#dca8ad','#f4dde0','#af7584'],['#7d9064','#d8d7ab','#586747'],
  ['#41536c','#9eb1c5','#273b55'],['#d59178','#f2d7c1','#aa664f'],['#a39e8e','#e2dfd1','#716d62']
];

const shoe = (p,i) => {
  const [main,light,dark] = palettes[i];
  const slide = p.category==='Slides';
  const high = p.slug==='wander-high' || p.slug==='summit-hiker';
  const upper = slide
    ? `<path d="M100 166 Q111 128 165 116 L332 100 Q361 96 372 123 L395 181 Q332 190 279 190 L132 193 Z" fill="${main}" stroke="${dark}" stroke-width="5"/><path d="M174 121 L292 110 Q310 151 309 184 L193 189 Q190 146 174 121Z" fill="${light}" stroke="${dark}" stroke-width="4"/><path d="M205 128 Q227 146 233 184 M241 123 Q264 148 269 184" fill="none" stroke="${main}" stroke-width="5" opacity=".65"/>`
    : `<path d="M49 196 Q63 179 94 164 L136 ${high?78:125} Q146 ${high?64:112} 170 ${high?80:123} L239 145 Q271 156 309 157 Q340 156 362 177 L415 197 Q441 203 446 225 L444 244 Q323 261 173 251 L58 235 Q42 223 49 196Z" fill="${main}" stroke="${dark}" stroke-width="5"/><path d="M136 ${high?80:125} Q152 ${high?99:134} 176 145 L211 164 L313 178 Q272 191 212 191 L109 181Z" fill="${light}" opacity=".9"/><path d="M133 ${high?88:130} Q148 ${high?105:145} 171 154 L203 174" fill="none" stroke="${dark}" stroke-width="6" opacity=".6"/><path d="M125 172 Q167 164 216 186 L300 191" fill="none" stroke="${dark}" stroke-width="3" opacity=".55"/><path d="M165 153 l36 11 M155 164 l37 12 M178 146 l37 11" stroke="#fffaf0" stroke-width="6" stroke-linecap="round"/><path d="M249 168 Q297 178 346 178" fill="none" stroke="${dark}" stroke-width="7" opacity=".34"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 330" role="img" aria-label="Illustrated ${p.name} shoe"><ellipse cx="249" cy="276" rx="189" ry="16" fill="#4a463b" opacity=".13"/>${upper}<path d="M47 224 Q91 245 166 244 L310 251 Q397 254 447 235 L452 248 Q443 270 404 274 L102 272 Q62 266 47 245Z" fill="#fbfaf4" stroke="${dark}" stroke-width="5"/><path d="M69 256 Q168 274 357 266 Q417 265 444 249" fill="none" stroke="#c8c8bd" stroke-width="4"/><path d="M319 250 Q351 260 382 252" fill="none" stroke="${main}" stroke-width="4" opacity=".7"/></svg>`;
};

await mkdir('public/assets',{recursive:true});
for (const [i,p] of products.entries()) await writeFile(`public/assets/${p.image}`,shoe(p,i));
await writeFile('public/assets/favicon.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="17" fill="#f47f6c"/><text x="8" y="44" font-family="Arial,sans-serif" font-size="34" font-weight="900" fill="#fff">su.</text></svg>');
console.log(`Generated ${products.length} original local shoe illustrations`);
