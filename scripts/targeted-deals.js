import { cardPriceWidget, isShoe, parseCard, plainText } from './collect-amazon.js';
import { jsonValueAfter, matchesProductPage, productPageBrand } from './product-metadata.js';
import { materialsInText } from '../public/materials.js';
import { audienceFromTitle } from '../public/catalog.js';
import { isBrowsePage, productLink, resultCardHtml, searchResultPages } from './search-pages.js';

const searches = [
  { term: 'chelsea boots', style: 'Chelsea' },
  { term: 'chelsea boots', style: 'Chelsea', node: '11721157011', path: '/Mens-Chelsea-Boots/b/ref=dp_bc_5' },
  { term: 'combat boots', style: 'Boots' },
  { term: 'combat boots', style: 'Boots', node: '11721162011', path: '/Mens-Combat-Boots/b/ref=dp_bc_5' },
  { term: 'mens boots', style: 'Boots', node: '679307011', path: '/Mens-Boots/b/ref=dp_bc_4' },
  { term: 'rain boots', style: 'Boots', node: '679266011', path: '/Mens-Rain-Boots/b/ref=dp_bc_5' },
  { term: 'canvas ankle boots', style: 'Boots' },
  { term: 'canvas sneakers', style: 'Canvas' },
  { term: 'high top canvas sneakers', style: 'Canvas' },
  { term: 'low top canvas sneakers', style: 'Canvas' },
  { term: 'canvas slip on shoes', style: 'Canvas' },
  { term: 'barefoot shoes', style: 'Barefoot' },
  { term: 'minimalist running shoes', style: 'Barefoot' },
  { term: 'trail running shoes', style: 'Barefoot', department: 'fashion-mens-shoes' },
  { term: 'trail running shoes', style: 'Barefoot', node: '1264575011', path: '/Mens-Trail-Running-Shoes/b/ref=dp_bc_6' },
  { term: 'mens fashion sneakers', style: 'Fashion', node: '679312011', path: '/Mens-Fashion-Sneakers/b/ref=dp_bc_4' },
  { term: 'womens fashion sneakers', style: 'Fashion', node: '679394011', path: '/womens-sneakers/b/ref=dp_bc_4' }
];
const departments = [
  { term: 'mens shoes', node: '679255011', path: '/Mens-Shoes/b/ref=dp_bc_3' },
  { term: 'womens shoes', node: '679337011', path: '/womens-shoes/b/ref=dp_bc_3' },
  { term: 'boys shoes', department: 'fashion-boys-shoes', keywords: '' },
  { term: 'girls shoes', department: 'fashion-girls-shoes', keywords: '' },
  { term: 'baby shoes', department: 'fashion-baby' }
];

function searchUrl(search) {
  if (search.url) return new URL(search.url);
  const url = new URL(search.path ?? '/s', 'https://www.amazon.com');
  const keywords = search.keywords ?? search.term;
  if (search.node) {
    url.searchParams.set('ie', 'UTF8');
    url.searchParams.set('node', search.node);
  }
  else if (keywords) url.searchParams.set('k', keywords);
  if (search.department) url.searchParams.set('i', search.department);
  if (search.deals) url.searchParams.set('rh', 'p_n_deal_type:23566065011');
  return url;
}

function category(text) {
  if (/\bboots?\b|booties/i.test(text)) return 'Boots';
  if (/\bcrocs?\b/i.test(text)) return 'Crocs';
  if (/\bslides?|slippers?|sandals?|flip.flops?\b/i.test(text)) return 'Slides';
  if (/\brunning|jogging\b/i.test(text)) return 'Running';
  if (/\bhiking|trail|outdoor\b/i.test(text)) return 'Outdoor';
  if (/\bsneakers?|trainers?|court\b/i.test(text)) return 'Sneakers';
  return 'Everyday';
}

function savings(price, listText, couponText) {
  if (!(price > 0)) return null;
  const basis = /\b(List(?: Price)?|Typical Price):\s*\$([\d,]+\.\d{2})\b/i.exec(listText);
  const referencePrice = dollars(basis?.[2]);
  const coupon = /\b(\d{1,3})\s*%\s*(?:off\s+)?coupon\b|\bcoupon\s*:?\s*(?:save(?: an extra)?\s+|apply\s+)?(\d{1,3})\s*%/i.exec(couponText);
  const percent = Number(coupon?.[1] ?? coupon?.[2]);
  const hasCoupon = percent > 0 && percent <= 100;
  if (!(referencePrice > price || hasCoupon)) return null;
  return { price, dealType: referencePrice > price ? 'reference-price' : 'coupon',
    ...(referencePrice > price ? { referencePrice } : {}),
    ...(referencePrice > price && /^typical/i.test(basis[1]) ? { referencePriceType: 'typical' } : {}),
    ...(hasCoupon ? { couponPercent: percent } : {}) };
}

export function resultCardSavings(card, price, asin) {
  for (const [, id] of card.matchAll(/<[^>]+\sdata-(?:csa-c-)?asin=["']([A-Z0-9]{10})["']/gi)) {
    if (id !== asin) return null;
  }
  const pricing = cardPriceWidget(card);
  const coupons = [];
  // Coupon badges may be a separate row from the price recipe.
  for (const [, label] of card.matchAll(/<span\b[^>]*\sclass=["'][^"']*\bs-coupon-(?:unclipped|highlight-color)\b[^"']*["'][^>]*>([^<>]*)<\/span>/gi)) {
    const percent = /^(?:save\s+|apply\s+)?([1-9]\d?|100)\s*%(?:\s+(?:(?:with|off)\s+)?coupon)?$/i.exec(plainText(label))?.[1];
    if (percent) coupons.push(percent + '% coupon');
  }
  return savings(price, plainText(pricing), coupons.join(' '));
}

// Isolate a single product widget so ads, installments and other colors cannot
// contribute either side of the price comparison.
function widget(html, id) {
  const start = html.indexOf('id="' + id + '"');
  if (start < 0) return '';
  const divs = /<\/?div\b[^>]*>/gi;
  divs.lastIndex = html.indexOf('>', start) + 1;
  let depth = 1;
  for (let tag; (tag = divs.exec(html));) {
    depth += tag[0][1] === '/' ? -1 : 1;
    if (!depth) return html.slice(start, tag.index);
  }
  return '';
}

const dollars = amount => Number(amount?.replaceAll(',', ''));

function productCouponText(html, asin) {
  const promo = widget(html, 'promoPriceBlockMessage_feature_div');
  const widgetAsin = /\bdata-csa-c-asin="([^"]+)"/i.exec(promo.split('>', 1)[0])?.[1];
  if (!widgetAsin || widgetAsin === asin) {
    // Terms links and unrelated promotions also live inside this widget.
    for (const [, text] of promo.matchAll(/<span\b[^>]*\sid="couponText[^"]*"[^>]*>([^<]*)/gi)) {
      const label = plainText(text);
      if (/^(?:apply\s+)?(?:[1-9]\d?|100)\s*%\s+(?:off\s+)?coupon$/i.test(label)) return label;
    }
  }
  return ['couponFeature', 'couponBadges_feature_div']
    .map(id => plainText(widget(html, id).replace(/^[^>]*>/, ''))).join(' ');
}

function footwearDepartments(breadcrumb) {
  const nodes = [];
  let inShoes = false;
  for (const [, href, content] of breadcrumb.matchAll(/<a\b[^>]*\shref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const label = plainText(content);
    if (/^Shoes$/i.test(label)) inShoes = true;
    if (!inShoes || !URL.canParse(href, 'https://www.amazon.com')) continue;
    const url = new URL(href.replaceAll('&amp;', '&'), 'https://www.amazon.com');
    if (url.origin === 'https://www.amazon.com' && !url.username && !url.password && isBrowsePage(url)) {
      nodes.push({ node: url.searchParams.get('node'), url: url.href, label });
    }
  }
  return nodes;
}

export function variantObservation(html, asin) {
  if (!matchesProductPage(html, asin)) return null;
  const variants = jsonValueAfter(html, 'dimensionValuesDisplayData') ?? {};
  const dims = jsonValueAfter(html, 'dimensions') ?? [];
  const values = variants[asin] ?? [];
  const selected = jsonValueAfter(html, 'sortedDimValuesForAllDims') ?? {};
  const children = new Set([
    ...Object.keys(variants), ...Object.values(jsonValueAfter(html, 'dimensionToAsinMap') ?? {}),
    ...Object.values(selected).flat().map(option => option?.defaultAsin).filter(Boolean)
  ]);
  const variantLinks = new Map();
  for (const [, path, child] of html.matchAll(/\bhref="(\/dp\/([A-Z0-9]{10})\/ref=twister_[^"#\s]*)"/g)) {
    if (children.has(child)) variantLinks.set(child, 'https://www.amazon.com' + path.replaceAll('&amp;', '&'));
  }
  function dimension(name) {
    const index = dims.findIndex(key => key === name || key === name + '_name');
    const options = selected[name + '_name'] ?? selected[name] ?? [];
    const value = values[index] ?? options.find(o => o.dimensionValueState === 'SELECTED')?.dimensionValueDisplayText;
    return typeof value === 'string' ? value.trim() : '';
  }
  const size = dimension('size');
  const color = dimension('color');
  const core = widget(html, 'corePriceDisplay_desktop_feature_div');
  const label = /id="apex-pricetopay-accessibility-label"[^>]*>\s*\$([\d,]+\.\d{2})(?:\s+with\s+[\d.]+ percent savings)?\s*<\/span>/i;
  const offscreen = /<span\b[^>]*class="[^"]*\bpriceToPay\b[^"]*"[^>]*>\s*<span class="a-offscreen">\s*\$([\d,]+\.\d{2})\s*<\/span>/i;
  const price = dollars(label.exec(core)?.[1] ?? offscreen.exec(core)?.[1]);
  const title = plainText(/id="productTitle"[^>]*>([\s\S]*?)<\/span>/i.exec(html)?.[1] ?? '');
  const breadcrumbHtml = widget(html, 'wayfinding-breadcrumbs_feature_div');
  const breadcrumb = plainText(breadcrumbHtml);
  const materials = materialsInText(title + ' ' + plainText(widget(html, 'productFactsDesktopExpander')));
  const boot = /\bboots?\b|\bbooties\b/i.test(title + ' ' + breadcrumb);
  const combat = boot && /\bcombat\b/i.test(title + ' ' + breadcrumb);
  const chelsea = /\bChelsea\b/i.test(title + ' ' + breadcrumb);
  const footwear = /\b(?:shoes|sneakers|boots)\b/i.test(breadcrumb.replace(/Clothing,\s*Shoes\s*&\s*Jewelry/i, ''));
  const fashion = /\bfashion sneakers\b/i.test(breadcrumb);
  const barefoot = /\bbarefoot\b|\bminimalist\b/i.test(title + ' ' + breadcrumb);
  const titleAudience = audienceFromTitle(title);
  const department = /\b(Women|Men)\b/.exec(breadcrumb)?.[1];
  const audience = titleAudience === 'Unisex' && !/\bunisex\b/i.test(title) && department ? department : titleAudience;
  const pricedVariant = price > 0 && (!dims.some(key => /^size(?:_name)?$/.test(key)) || Boolean(size)) &&
    (!dims.some(key => /^color(?:_name)?$/.test(key)) || Boolean(color));
  const offer = pricedVariant ? savings(price, plainText(core), productCouponText(html, asin)) : null;
  if (offer && size && color) offer.offerVariant = { size, color };
  const imageTag = /<img\b[^>]*\sid="landingImage"[^>]*>/i.exec(html)?.[0] ?? '';
  const imageUrl = /\ssrc="(https:\/\/m\.media-amazon\.com\/images\/I\/[^"]+\.jpg)"/i.exec(imageTag)?.[1];
  return { title, imageUrl, variants: children, variantLinks, departments: footwearDepartments(breadcrumbHtml),
    boot, combat, chelsea, footwear, fashion, barefoot, audience, materials,
    category: category(title + ' ' + breadcrumb), price, offer, pricedVariant };
}

export async function collectTargetedDeals(loadPage, observedDate, term, {
  includeDepartments = false, productAsins, catalog = [], report = () => {}
} = {}) {
  const sources = includeDepartments ? [...departments, ...searches, { term: 'shoes', deals: true }] : searches;
  const selected = term ? sources.filter(search => [search.term, search.style].some(value => value?.toLowerCase() === term.toLowerCase())) : sources;
  if (!selected.length) throw new Error('Unknown footwear search: ' + term);
  const candidates = new Map();
  const verified = new Map();
  const examined = new Set();
  const coverage = { pages: 0, departmentsDiscovered: 0, variantsDiscovered: 0,
    failedSearches: 0, skippedSearches: 0, checked: 0, unreadable: 0, pending: 0, stopped: false };
  const knownNodes = new Set(selected.map(search => search.node).filter(Boolean));
  let unavailable = 0;

  const catalogQueue = [];
  const listingQueue = [];
  const variantQueue = [];
  const queues = [catalogQueue, listingQueue, variantQueue].map(items => ({ items, cursor: 0 }));
  let scheduled = 0;
  const pendingSearches = [];
  function addSearch(search) {
    const first = searchUrl(search);
    pendingSearches.push({ search, first, pages: searchResultPages(first, loadPage) });
  }
  if (!productAsins) selected.forEach(addSearch);
  function addDepartments(nodes, sourceUrl, style) {
    for (const { node, url, label } of nodes) {
      if (knownNodes.has(node)) continue;
      knownNodes.add(node);
      coverage.departmentsDiscovered++;
      report({ event: 'department', node, label, sourceUrl, url });
      addSearch({ term: label, node, url, style });
    }
  }
  function newCandidate(queue, asin, sourceUrl, styles = new Set()) {
    const productUrl = 'https://www.amazon.com/dp/' + asin;
    const candidate = { product: { asin, productUrl, sourceUrl: sourceUrl ?? productUrl, observedDate, brand: 'Unspecified' }, styles };
    candidates.set(asin, candidate);
    queue.push(candidate);
    scheduled++;
    return candidate;
  }
  function useProductLink(candidate, link) {
    if (!link) return;
    if (!candidate.pageUrl || candidate.pageUrl === candidate.attemptedUrl) candidate.pageUrl = link;
    if (candidate.unreadable && !candidate.retried && candidate.pageUrl !== candidate.attemptedUrl) {
      candidate.retried = true;
      variantQueue.push(candidate);
      scheduled++;
    }
  }
  for (const asin of productAsins ?? (includeDepartments ? catalog.map(p => p.asin) : [])) {
    if (!candidates.has(asin)) newCandidate(catalogQueue, asin);
  }

  function recordPage(search, { html, tags, browse, departments, sourceUrl, page }) {
    coverage.pages++;
    const count = tags.length + browse.length;
    report({ event: 'search-page', sourceUrl, cards: count });
    addDepartments(departments, sourceUrl, search.style);
    const current = new URL(sourceUrl);
    const searchCards = tags.map(tag => ({ asin: /\bdata-asin="([A-Z0-9]{10})"/.exec(tag[0])?.[1], tag }));
    for (const { asin, tag, pageUrl } of [...searchCards, ...browse]) {
      if (!asin) continue;
      report({ event: 'result-card', asin, sourceUrl });
      const card = tag ? resultCardHtml(html, tag) : '';
      const product = parseCard(card, asin, 'Everyday', sourceUrl, observedDate);
      if (product && /\b(jibbitz|charms?|shoelaces?|insoles?|socks?|accessories)\b/i.test(product.title)) {
        report({ event: 'product', asin, outcome: 'accessory' });
        continue;
      }
      // Amazon sometimes omits the title or price widget. The ASIN still
      // identifies a candidate whose title, category and price can be verified.
      const candidate = candidates.get(asin) ?? newCandidate(listingQueue, asin, sourceUrl);
      candidate.listed = true;
      candidate.styles.add(search.style);
      const link = pageUrl ?? [...card.matchAll(/<a\b[^>]*>/gi)]
        .map(([anchor]) => productLink(anchor, current)).find(link => link?.asin === asin)?.pageUrl;
      useProductLink(candidate, link);
      if (product && !candidate.product.title) candidate.product = product;
      if (product && candidate.product.brand === 'Unspecified') candidate.product.brand = product.brand;
      // A department result can establish a discount even if the detail page is unavailable.
      if (!includeDepartments || !product || candidate.rejected || examined.has(asin)) continue;
      const offer = resultCardSavings(card, product.price, asin);
      if (offer && (!verified.has(asin) || offer.referencePrice)) {
        report({ event: 'card-offer', asin, ...offer });
        const image = /<img\b(?=[^>]*\bclass="s-image")[^>]*\bsrc="(https:\/\/m\.media-amazon\.com\/images\/I\/[^"]+\.jpg)"/i.exec(card);
        verified.set(asin, { ...product, ...offer, offerEvidence: { source: 'search-widget', url: sourceUrl }, category: category(product.brand + ' ' + product.title),
          ...(image ? { imageUrl: image[1] } : {}) });
      }
    }
    console.log(search.term + ' page ' + page + ': ' + count + ' result cards');
  }
  async function readSearch() {
    const job = pendingSearches.shift();
    try {
      const result = await job.pages.next();
      if (!result.done) recordPage(job.search, result.value);
      unavailable = 0;
      if (job.pages.hasMore) pendingSearches.push(job);
    } catch (error) {
      coverage.failedSearches++;
      report({ event: 'search-failed', sourceUrl: job.first.href, reason: error.message });
      console.log('Incomplete search: ' + error.message);
      unavailable = error.status === 503 ? unavailable + 1 : 0;
      if (error.stopCollection || unavailable >= 3) coverage.stopped = true;
    }
  }

  async function inspectProduct(candidate) {
    const { product, pageUrl, styles } = candidate;
    const decision = (outcome, detail = {}) => report({ event: 'product', asin: product.asin, outcome, ...detail });
    if (candidate.unreadable) coverage.unreadable--;
    candidate.unreadable = false;
    candidate.attemptedUrl = pageUrl ?? product.productUrl;
    function unreadable(outcome, detail) {
      candidate.unreadable = true;
      coverage.unreadable++;
      decision(outcome, detail);
      useProductLink(candidate, candidate.pageUrl);
    }
    let html;
    try { html = await loadPage(candidate.attemptedUrl, { allowMissing: true }); }
    catch (error) {
      if (error.stopCollection) coverage.stopped = true;
      unreadable('request-failed', { reason: error.message });
      return false;
    }
    const observation = variantObservation(html, product.asin);
    if (!observation) { unreadable('no-matching-product-page'); return; }
    coverage.checked++;
    const title = observation.title || product.title;
    if (!title || !isShoe(title) || /\b(?:jibbitz|charms?)\b/i.test(title)) {
      candidate.rejected = true;
      verified.delete(product.asin);
      decision('invalid-footwear-title');
      return;
    }
    const isCanvas = observation.materials.includes('Canvas');
    if (!observation.footwear || (!includeDepartments && !productAsins &&
        !(styles.has('Boots') && observation.boot || styles.has('Chelsea') && observation.chelsea || styles.has('Canvas') && isCanvas ||
          styles.has('Fashion') && observation.fashion || styles.has('Barefoot') && observation.barefoot))) {
      candidate.rejected = true;
      verified.delete(product.asin);
      decision('outside-footwear-scope');
      return;
    }

    if (includeDepartments && !productAsins) addDepartments(observation.departments, product.productUrl);
    for (const asin of productAsins ? [] : observation.variants) {
      if (!/^[A-Z0-9]{10}$/.test(asin) || asin === product.asin) continue;
      let child = candidates.get(asin);
      if (!child) {
        child = newCandidate(variantQueue, asin, product.sourceUrl === product.productUrl ? undefined : product.sourceUrl, new Set(styles));
        coverage.variantsDiscovered++;
        report({ event: 'variant', asin, parent: product.asin });
      } else {
        for (const style of styles) child.styles.add(style);
      }
      useProductLink(child, observation.variantLinks.get(asin));
    }
    if (!observation.pricedVariant) { unreadable('unverified-variant-price'); return; }
    examined.add(product.asin);
    const card = verified.get(product.asin);
    if (!observation.offer) {
      candidate.priceObservation = { asin: product.asin, productUrl: product.productUrl, sourceUrl: product.sourceUrl, observedDate,
        title, category: observation.category, audience: observation.audience, price: observation.price,
        brand: product.brand === 'Unspecified' ? productPageBrand(html, product.asin) ?? product.brand : product.brand,
        ...(observation.imageUrl ? { imageUrl: observation.imageUrl } : {}) };
      verified.delete(product.asin);
      decision('no-measurable-savings', { price: observation.price });
      return;
    }
    const style = observation.combat ? 'Combat' : observation.barefoot ? 'Barefoot' : observation.chelsea ? 'Chelsea' : observation.fashion ? 'Fashion' : null;
    verified.set(product.asin, {
      ...product, ...observation.offer, offerEvidence: { source: 'product-widget', url: product.productUrl },
      title: observation.title || product.title,
      category: observation.chelsea ? 'Boots' : observation.fashion ? 'Sneakers' : observation.category,
      audience: observation.audience,
      brand: product.brand === 'Unspecified' ? productPageBrand(html, product.asin) ?? product.brand : product.brand,
      ...(observation.imageUrl || card?.imageUrl ? { imageUrl: observation.imageUrl || card.imageUrl } : {}),
      ...(style ? { style } : {}),
      materials: observation.materials
    });
    decision('verified', observation.offer);
  }
  let checked = 0;
  let nextQueue = 0;
  let failedBatches = 0;
  while (!coverage.stopped && (pendingSearches.length || checked < scheduled)) {
    if (pendingSearches.length) await readSearch();
    // In a style-only sweep, collect all matching styles before evaluating the model.
    if (coverage.stopped || (!includeDepartments && pendingSearches.length) || checked >= scheduled) continue;
    const batch = [];
    while (batch.length < 3 && checked + batch.length < scheduled) {
      const queue = queues[nextQueue];
      nextQueue = (nextQueue + 1) % queues.length;
      if (queue.cursor < queue.items.length) batch.push(queue.items[queue.cursor++]);
    }
    const results = await Promise.all(batch.map(inspectProduct));
    checked += batch.length;
    if (checked % 60 === 0) console.log('Checked ' + checked + '/' + scheduled + ' product pages');
    failedBatches = results.every(result => result === false) ? failedBatches + 1 : 0;
    if (failedBatches >= 3) coverage.stopped = true;
  }
  coverage.skippedSearches = pendingSearches.length;
  coverage.pending = scheduled - checked;
  // Keep full-price result listings as future family entry points, without adding
  // every full-price size and color to the public catalog file.
  const priceOnly = new Map();
  if (includeDepartments) for (const [asin, candidate] of candidates) {
    if (candidate.listed && candidate.priceObservation && !verified.has(asin)) priceOnly.set(asin, candidate.priceObservation);
  }
  return { verified, priceOnly, examined, coverage };
}
