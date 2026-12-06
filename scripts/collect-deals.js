import { writeFile } from 'node:fs/promises';
import { products as existing } from '../public/catalog-source.js';
import { parseCard } from './collect-amazon.js';

const terms = ['shoe', 'crocs', 'boot', 'boots', 'sneaker', 'sneakers'];
const date = new Date().toISOString().slice(0, 10);
const headers = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36', 'accept-language': 'en-US,en;q=0.9' };
const byAsin = new Map(existing.map(p => [p.asin, p]));
const found = new Map();
const dollars = text => Number(text.replaceAll(',', ''));

function audience(title) {
  const t = title.toLowerCase();
  if (/\bunisex\b/.test(t)) return 'Unisex';
  const kids = /\b(kids?|boys?|girls?|toddler|little kid|big kid|youth|infant|baby)\b/.test(t);
  const men = /\b(men|mens|men's|man|male)\b/.test(t);
  const women = /\b(women|womens|women's|ladies|lady|female)\b/.test(t);
  if (kids) return 'Kids';
  if (men && women) return 'Unisex';
  if (men) return 'Men';
  if (women) return 'Women';
  return 'Not specified';
}

function category(title, brand) {
  const t = `${brand} ${title}`.toLowerCase();
  if (/\bboot(s)?\b|bootie/.test(t)) return 'Boots';
  if (/\bcrocs?\b/.test(t)) return 'Crocs';
  if (/\bslide(s)?\b|slipper|sandal|flip.flop/.test(t)) return 'Slides';
  if (/\brunning\b|runner|jogging/.test(t)) return 'Running';
  if (/\bhiking\b|trail|outdoor/.test(t)) return 'Outdoor';
  if (/\bsneaker(s)?\b|trainer|court/.test(t)) return 'Sneakers';
  return 'Everyday';
}

for (const term of terms) {
  for (const page of [1, 2]) {
    const sourceUrl = `https://www.amazon.com/s?k=${encodeURIComponent(term)}&rh=p_n_deal_type%3A23566065011&page=${page}`;
    const response = await fetch(sourceUrl, { headers, signal: AbortSignal.timeout(45000) });
    if (!response.ok) throw new Error(`${sourceUrl}: HTTP ${response.status}`);
    const html = await response.text();
    const tags = [...html.matchAll(/<div\b[^>]*\bdata-component-type="s-search-result"[^>]*>/g)];
    if (!tags.length) throw new Error(`No result cards: ${sourceUrl}`);
    let accepted = 0;
    for (let i = 0; i < tags.length; i++) {
      const asin = /\bdata-asin="([A-Z0-9]{10})"/.exec(tags[i][0])?.[1];
      if (!asin) continue;
      const card = html.slice(tags[i].index, tags[i + 1]?.index ?? html.length);
      const parsed = parseCard(card, asin, 'Everyday', sourceUrl, date);
      if (!parsed || !Number.isFinite(parsed.price)) continue;
      const plain = card.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
      const list = /\bList:\s*\$([\d,]+\.\d{2})\b/i.exec(plain);
      const referencePrice = list ? dollars(list[1]) : null;
      const coupon = /\b(\d{1,2})% off coupon\b/i.exec(plain);
      const limited = /\bLimited time deal\b/i.test(plain);
      if (!(referencePrice > parsed.price || coupon || limited)) continue;
      if (/\b(jibbitz|charms?|shoe\s*laces?|shoelaces?|insoles?|socks?|accessor(?:y|ies))\b/i.test(parsed.title)) continue;
      const prior = byAsin.get(asin);
      const product = {
        ...(prior ?? parsed),
        ...(prior ? {} : { category: category(parsed.title, parsed.brand) }),
        price: parsed.price,
        sourceUrl,
        observedDate: date,
        audience: audience(parsed.title),
        dealType: referencePrice > parsed.price ? 'reference-price' : coupon ? 'coupon' : 'limited-time',
        ...(referencePrice > parsed.price ? { referencePrice } : {}),
        ...(coupon ? { couponPercent: Number(coupon[1]) } : {})
      };
      if (!found.has(asin) || (product.referencePrice && !found.get(asin).referencePrice)) found.set(asin, product);
      accepted++;
    }
    console.log(`${term} page ${page}: ${tags.length} cards, ${accepted} offers`);
  }
}

if (found.size < 30) throw new Error(`Only ${found.size} offers found; leaving source unchanged`);
const output = existing.map(p => found.get(p.asin) ?? p);
for (const [asin, p] of found) if (!byAsin.has(asin)) output.push(p);
for (const product of output) product.audience = audience(product.title);
await writeFile(new URL('../public/catalog-source.js', import.meta.url), `// Amazon search observations collected through ${date} UTC.\nexport const products = ${JSON.stringify(output, null, 2)};\n`);
console.log(`Saved ${found.size} observed offers; ${output.length} total records`);
