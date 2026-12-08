import { fetchRetailPage, readRetailHtml } from './retailer-fetch.js';
import { mkdir, open, readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { products as existing } from '../public/catalog-source.js';
import { audienceFromTitle, hasDealSavings } from '../public/catalog.js';
import { writeCatalogSnapshot } from './collect-amazon.js';
import { collectTargetedDeals } from './targeted-deals.js';
import { collectImages } from './collect-images.js';
import { fillMissingBrands } from './product-metadata.js';

const option = flag => process.argv.includes(flag) ? process.argv[process.argv.indexOf(flag) + 1] : undefined;
const captureRun = process.argv.includes('--product-pages');
const capturedDir = option('--product-pages');
const date = captureRun ? option('--observed-date') : new Date().toISOString().slice(0, 10);
if (captureRun && (!capturedDir || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') ||
    !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date ||
    date > new Date().toISOString().slice(0, 10))) {
  throw new Error('Use --product-pages DIRECTORY --observed-date YYYY-MM-DD with the date the pages were captured.');
}
const byAsin = new Map(existing.map(p => [p.asin, p]));
const targetedOnly = process.argv.includes('--targeted');
let accessError;

async function loadPage(url, { allowMissing = false } = {}) {
  if (accessError) throw accessError;
  let response = await fetchRetailPage(url, { signal: AbortSignal.timeout(45000) });
  if (!allowMissing && [502, 503, 504].includes(response.status) && !response.headers.has('retry-after') &&
      !response.headers.has('x-amzn-waf-action')) {
    await response.body?.cancel();
    await new Promise(resolve => setTimeout(resolve, 3000));
    response = await fetchRetailPage(url, { signal: AbortSignal.timeout(45000) });
  }
  const challenge = /^(?:challenge|captcha)$/i.test(response.headers.get('x-amzn-waf-action') ?? '');
  if (challenge || !response.ok) {
    await response.body?.cancel();
    if (!challenge && allowMissing && [404, 410].includes(response.status)) return '';
    const error = Object.assign(new Error(url + ': HTTP ' + response.status + (challenge ? ' (verification required)' : '')), {
      status: response.status
    });
    if (challenge || [401, 403, 429].includes(response.status) || response.headers.has('retry-after')) {
      accessError = Object.assign(error, { stopCollection: true });
    }
    throw error;
  }
  const html = await readRetailHtml(response);
  const challengeShell = /<title>\s*(?:&nbsp;)?\s*<\/title>/i.test(html) && /\btriggerInterstitialChallenge\b/.test(html);
  if (challengeShell || /Enter the characters you see below|id="captchacharacters"|Click the button below to continue shopping/i.test(html)) {
    accessError = Object.assign(new Error('Amazon returned a verification page at ' + url), { stopCollection: true });
    throw accessError;
  }
  return html;
}

function retireOffer(product) {
  const { dealType, referencePrice, referencePriceType, couponPercent, offerVariant, offerEvidence, ...observation } = product;
  return observation;
}

if (process.argv.includes('--brands-only')) {
  await fillMissingBrands(existing, loadPage, { includeArchived: true });
  await writeCatalogSnapshot(existing.map(p => p.dealType && !hasDealSavings(p) ? retireOffer(p) : p), date);
  process.exit(0);
}

const productAsins = captureRun ? (await readdir(capturedDir)).filter(f => /^[A-Z0-9]{10}\.html$/.test(f)).map(f => f.slice(0, 10)) : undefined;
if (captureRun && !productAsins.length) throw new Error('No ASIN.html product pages in ' + capturedDir);
const readProduct = captureRun ? url => readFile(join(capturedDir, new URL(url).pathname.split('/')[2] + '.html'), 'utf8') : loadPage;
const logDir = resolve('.catalog-runs');
await mkdir(logDir, { recursive: true });
const logPath = join(logDir, date + '-' + randomUUID() + '.jsonl');
const logFile = await open(logPath, 'wx');
const log = logFile.createWriteStream();
console.log('Sweep report: ' + logPath);
const report = row => log.write(JSON.stringify(row) + '\n');
const { verified, priceOnly, examined, coverage } = await collectTargetedDeals(readProduct, date, option('--targeted'), {
  includeDepartments: !targetedOnly && !captureRun, productAsins, catalog: existing, report
});
const incomplete = Boolean(coverage.stopped || coverage.failedSearches || coverage.unreadable || coverage.pending);
let missingImages = [];
console.log(`Read ${coverage.pages} result pages and ${coverage.checked} product pages. ` +
  `${coverage.failedSearches} incomplete searches, ${coverage.skippedSearches} skipped searches, ${coverage.unreadable} unreadable products, ${coverage.pending} pending products.`);
if (!verified.size && !examined.size) {
  console.log('No new offer evidence. Existing catalog retained.');
} else {
  const output = existing.map(product => {
    if (captureRun && product.observedDate > date) return product;
    if (verified.has(product.asin)) return verified.get(product.asin);
    if (!product.dealType) return priceOnly.get(product.asin) ?? product;
    // Missing from a partial run is different from observing that a price reduction ended.
    if ((targetedOnly || captureRun || incomplete) && hasDealSavings(product) &&
        !examined.has(product.asin)) return product;
    return priceOnly.get(product.asin) ?? retireOffer(product);
  });
  for (const [asin, product] of verified) if (!byAsin.has(asin)) output.push(product);
  for (const [asin, product] of priceOnly) if (!byAsin.has(asin)) output.push(product);
  for (const records of [verified, priceOnly]) {
    for (const product of records.values()) {
      product.audience ??= audienceFromTitle(product.title);
      if (product.brand === 'Unspecified') product.brand = byAsin.get(product.asin)?.brand ?? product.brand;
    }
  }
  if (!coverage.stopped) await fillMissingBrands([...verified.values()], readProduct);
  if (!captureRun && verified.size) {
    missingImages = await collectImages(output, { requested: new Set(verified.keys()), loadPage: coverage.stopped ? null : readProduct });
    for (const asin of missingImages) report({ event: 'image-unavailable', asin });
  }
  await writeCatalogSnapshot(output, date);
  console.log(`Saved ${verified.size} observed offers; ${output.length} total records`);
}
report({ event: 'summary', ...coverage, verified: verified.size, missingImages: missingImages.length });
await new Promise((done, reject) => { log.once('error', reject); log.end(done); });
if (incomplete || missingImages.length) process.exitCode = 2;
