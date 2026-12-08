import { fetchRetailPage, readRetailHtml } from './retailer-fetch.js';
import { randomUUID } from 'node:crypto';
import { rename, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resultCardHtml, searchResultPages } from './search-pages.js';

const SEARCHES = [
  ['Sneakers', 'sneakers shoes'],
  ['Running', 'running shoes'],
  ['Everyday', 'casual walking shoes'],
  ['Slides', 'slide sandals shoes'],
  ['Outdoor', 'hiking shoes']
];
const MIN_PRODUCTS = 300;
const OUTPUT = fileURLToPath(new URL('../public/catalog-source.js', import.meta.url));
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36';

function decodeHtml(value) {
  const named = {
    amp: '&', apos: "'", copy: '©', gt: '>', hellip: '…', lt: '<',
    mdash: '—', nbsp: ' ', ndash: '–', quot: '"', reg: '®',
    rsquo: '’', trade: '™'
  };
  return value.replace(/&(#(?:x[\da-f]+|\d+)|[a-z]+);/gi, (entity, code) => {
    if (code[0] !== '#') return named[code.toLowerCase()] ?? entity;
    const point = code[1].toLowerCase() === 'x'
      ? Number.parseInt(code.slice(2), 16)
      : Number.parseInt(code.slice(1), 10);
    return Number.isInteger(point) && point > 0 && point <= 0x10ffff
      ? String.fromCodePoint(point)
      : entity;
  });
}

export function plainText(html) {
  return decodeHtml(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

export function isShoe(title) {
  // Many real shoe listings use only a model name (for example, "Women's 327").
  // The shoe search and result card establish context; exclude clear accessories.
  return !/\b(shoe\s*(?:laces?|racks?|organizers?|boxes?|horns?|cleaners?|polish|bags?|charms?|covers?|trees?|stretchers?|shapers?|inserts?|dryers?)|boot\s*dryers?|fracture\s*boots?|cam\s*walker|massagers?|compression\s*recovery\s*boots?|shoelaces?|insoles?|socks?|orthotics?|cleaning|storage|accessories|stickers?|shirts?|pants?|dresses?|gloves?|hats?|blu[ -]?ray|dvd|movie|film|soundtrack|video game|book)\b/i.test(title);
}

export function cardPriceWidget(card) {
  const tag = /<div\b[^>]*\sdata-cy=["']price-recipe["'][^>]*>/i.exec(card);
  return tag ? resultCardHtml(card, tag) : '';
}

export function parseCard(card, asin, category, sourceUrl, observedDate) {
  const titleStart = card.indexOf('data-cy="title-recipe"');
  if (titleStart < 0) return null;
  const laterBlocks = ['reviews-block', 'price-recipe', 'delivery-recipe']
    .map(name => card.indexOf(`data-cy="${name}"`, titleStart + 1))
    .filter(index => index >= 0);
  const titleEnd = Math.min(card.length, titleStart + 6000, ...laterBlocks);
  const headings = [...card.slice(titleStart, titleEnd).matchAll(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/gi)];
  const brandHeading = headings.find(match => /\bs-line-clamp-1\b/.test(match[1]));
  const titleHeading = headings.find(match => /\ba-text-normal\b/.test(match[1]));
  if (!titleHeading) return null;

  const brand = brandHeading ? plainText(brandHeading[2]) : 'Unspecified';
  const title = plainText(titleHeading[2]);
  if (!brand || !title || !isShoe(title)) return null;

  const product = {
    asin, brand, title, category,
    productUrl: `https://www.amazon.com/dp/${asin}`,
    sourceUrl, observedDate
  };
  const priceBlock = cardPriceWidget(card);
  if (priceBlock) {
    const price = /<span\b(?=[^>]*\bclass="[^"]*\ba-price\b[^"]*")(?=[^>]*\bdata-a-color="base")[^>]*>\s*<span\b[^>]*\bclass="a-offscreen"[^>]*>([^<]+)<\/span>/i.exec(priceBlock)?.[1];
    const amount = /^\$([\d,]+\.\d{2})$/.exec(price?.trim() ?? '');
    if (amount) product.price = Number(amount[1].replaceAll(',', ''));
  }
  return product;
}

export function parseSearchPage(html, category, sourceUrl, observedDate) {
  const tags = [...html.matchAll(/<div\b[^>]*\bdata-component-type="s-search-result"[^>]*>/g)];
  if (tags.length === 0) throw new Error(`No search result cards at ${sourceUrl}`);
  const products = [];
  for (let index = 0; index < tags.length; index++) {
    const asin = /\bdata-asin="([A-Z0-9]{10})"/.exec(tags[index][0])?.[1];
    if (!asin) continue;
    const card = html.slice(tags[index].index, tags[index + 1]?.index ?? html.length);
    const product = parseCard(card, asin, category, sourceUrl, observedDate);
    if (product) products.push(product);
  }
  return { cards: tags.length, products };
}

async function collect() {
  if (!process.env.HTTPS_PROXY) throw new Error('HTTPS_PROXY is absent; proxy configuration is required');
  if (!process.execArgv.includes('--use-env-proxy')) {
    throw new Error('Run with node --use-env-proxy scripts/collect-amazon.js');
  }

  const observedDate = new Date().toISOString().slice(0, 10);
  const products = [];
  const asins = new Set();
  async function loadPage(sourceUrl) {
    const response = await fetchRetailPage(sourceUrl, {
      signal: AbortSignal.timeout(30000),
      headers: { 'user-agent': USER_AGENT, 'accept-language': 'en-US,en;q=0.9' }
    });
    if (response.status !== 200 || response.url !== sourceUrl) {
      await response.body?.cancel();
      throw new Error(`Search request failed at ${sourceUrl}: HTTP ${response.status}`);
    }
    return readRetailHtml(response);
  }
  for (const [category, query] of SEARCHES) {
    const firstUrl = 'https://www.amazon.com/s?k=' + encodeURIComponent(query) + '&page=1';
    for await (const { html, tags, page, sourceUrl } of searchResultPages(firstUrl, loadPage)) {
      if (!tags.length) continue;
      const parsed = parseSearchPage(html, category, sourceUrl, observedDate);
      let added = 0;
      for (const product of parsed.products) {
        if (asins.has(product.asin)) continue;
        asins.add(product.asin);
        products.push(product);
        added++;
      }
      console.log(`${category} page ${page}: ${parsed.cards} cards, ${added} unique shoes`);
    }
  }

  const categories = new Set(products.map(product => product.category));
  if (products.length < MIN_PRODUCTS || categories.size !== SEARCHES.length) {
    throw new Error(`Snapshot quota failed: ${products.length} unique shoes across ${categories.size} categories; required ${MIN_PRODUCTS} across ${SEARCHES.length}`);
  }

  await writeCatalogSnapshot(products, observedDate);
  console.log(`Wrote ${products.length} unique shoes to ${OUTPUT} (${observedDate} UTC)`);
}

export async function writeCatalogSnapshot(products, observedDate) {
  const content = `// Amazon search observations collected through ${observedDate} UTC.\nexport const products = ${JSON.stringify(products, null, 2)};\n`;
  const temporary = resolve(dirname(OUTPUT), `.catalog-source.${process.pid}.${randomUUID()}.tmp`);
  try {
    await writeFile(temporary, content, { encoding: 'utf8', flag: 'wx' });
    await rename(temporary, OUTPUT);
  } finally {
    await rm(temporary, { force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) await collect();
