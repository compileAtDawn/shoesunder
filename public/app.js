import { animatePage } from './page-motion.js';
import { budgets, brands, categories, audiences, sizeOptions, availableMaterials, colors, products, isHomePage, readState, filterProducts, distinctOffers, paginateProducts, stateUrl } from './catalog.js';
import { picksDay, picksForDate, nextPicksCountdown } from './todays-picks.js';
import { audienceIcons } from './audience-icons.js';
import { categoryIcons } from './category-icons.js';
import { colorSwatches, colorwaySwatch } from './colorway.js';
import { brandArtwork } from './brand-artwork.js';

const app = document.querySelector('#app');
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const priceText = p => p.price === null ? 'Price unavailable' : money(p.price);
const observationText = p => p.price === null ? '' : `Observed on ${p.observedDate}`;
function priceMarkup(p, observation = observationText(p), catalogOffer = '') {
  const reference = p.price !== null && p.referencePrice ? `<s>${money(p.referencePrice)}</s>` : '';
  const variant = p.offerVariant ? `<span>${escapeHtml(p.offerVariant.color)} · Size ${escapeHtml(p.offerVariant.size)}</span>` : '';
  const qualifier = p.couponPercent !== null ? '<small>before coupon</small>' : '';
  const offer = catalogOffer ? `<span class="card-offer">${escapeHtml(catalogOffer)}</span>` : '';
  return `<strong>${priceText(p)}</strong>${reference}${qualifier}${offer}${variant}${observation ? `<span>${escapeHtml(observation)}</span>` : ''}`;
}
function offerLabel(p) {
  const offers = [];
  if (p.discountPercent !== null) offers.push(`${p.discountPercent}% off ${p.referencePriceType} price`);
  if (p.couponPercent !== null) offers.push(`${p.couponPercent}% coupon`);
  return offers.join(' · ');
}
const offerNote = p => p.discountPercent !== null ? `Compared with Amazon's listed ${money(p.referencePrice)} ${p.referencePriceType} price` : `Amazon advertised a ${p.couponPercent}% coupon for this offer`;
const placeholder = () => '<span role="img" aria-label="Product image unavailable">Product image unavailable</span>';
const productImage = (p, priority = false) => p.image
  ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'} draggable="false" decoding="async">`
  : placeholder();

const brandMarks = new Map([
  ['adidas', 'adidas'], ['asics', 'asics'], ['brooks', 'brooks'], ['crocs', 'crocs'],
  ['new balance', 'newbalance'], ['nike', 'nike'], ['puma', 'puma'], ['reebok', 'reebok'],
  ['skechers', 'skechers'], ['under armour', 'underarmour'],
  ['columbia', 'columbia'], ['guess', 'guess'], ['on', 'on'], ['peloton', 'peloton'],
  ['clarks', 'clarks'], ['cole haan', 'colehaan'], ['merrell', 'merrell'],
  ['saucony', 'saucony'], ['steve madden', 'stevemadden'],
  ['dc shoes', 'dcshoes'], ['vans', 'vans']
]);

function brandIcon(brand) {
  const key = brand.toLowerCase();
  const mark = brandMarks.get(key);
  if (mark) return `<img class="title-mark" src="/assets/brands/${mark}.svg" alt="">`;
  const image = brandArtwork.get(key);
  if (image) return `<img class="title-mark" src="/assets/brands/${image}" alt="" loading="lazy" decoding="async">`;
  const initials = brand === 'Unspecified' ? '?' : brand.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  return `<span class="brand-initials" aria-hidden="true">${escapeHtml(initials)}</span>`;
}


let activePress = null;
let blockedCardClick = null;

function holdTarget(node) {
  return node.closest?.('.product-art img, .detail-art img');
}

function clearPress() {
  if (!activePress) return;
  clearTimeout(activePress.timer);
  if (activePress.source === 'touch') {
    activePress.target.removeEventListener('touchmove', movePhotoTouch);
    if (activePress.zoomed) document.documentElement.classList.remove('photo-hold-active');
  }
  activePress.target.closest('.product-art, .detail-art')?.classList.remove('is-zoomed');
  const card = activePress.target.closest('.product-card');
  if (activePress.zoomed && card) {
    blockedCardClick = { target: card, until: Date.now() + 750 };
  }
  activePress = null;
}

function zoomImage(press) {
  if (press.source === 'touch') document.documentElement.classList.add('photo-hold-active');
  press.target.closest('.product-art, .detail-art')?.classList.add('is-zoomed');
  press.zoomed = true;
}

function startPress(source, id, x, y, target) {
  clearPress();
  const press = { source, id, x, y, target, zoomed: false, timer: null };
  press.timer = setTimeout(() => {
    if (activePress === press && target.isConnected) zoomImage(press);
  }, 350);
  activePress = press;
}

function photoAttributes(p) {
  const swatch = colorwaySwatch(p.color);
  return `<div class="product-classification photo-attributes" aria-hidden="true">
    <span data-help="Category · ${escapeHtml(p.category)}">${catalogIcon(categoryIcons[p.category])}<span class="photo-label">${escapeHtml(p.category)}</span></span>
    <span class="photo-color" data-help="Color"><span class="color-swatch"${swatch ? ` style="--swatch:${swatch.background}"` : ''}></span></span>
    <span data-help="Audience · ${escapeHtml(p.audience)}">${catalogIcon(audienceIcons[p.audience])}<span class="photo-label">${escapeHtml(p.audience)}</span></span>
  </div>`;
}

function productCard(p, returnUrl, { featured = false, catalogTile = false } = {}) {
  const href = `/shoe/${p.slug}?from=${encodeURIComponent(returnUrl)}`;
  const metadata = p.color;
  const audience = escapeHtml(p.audience);
  const category = escapeHtml(p.category);
  const observation = catalogTile ? '' : observationText(p);
  const offer = offerLabel(p);
  const price = `<div class="price">${priceMarkup(p, observation, catalogTile ? offer : '')}</div>`;
  const comparison = [
    p.discountPercent !== null && `${p.discountPercent}% off the ${money(p.referencePrice)} ${p.referencePriceType} price`,
    p.couponPercent !== null && `before coupon, ${p.couponPercent}% coupon`
  ].filter(Boolean).join(', ');
  return `<a class="product-card${featured ? ' picks-card' : ''}" href="${href}" data-link aria-label="View ${escapeHtml(p.name)}, ${category}, ${audience}, ${metadata ? escapeHtml(metadata) + ', ' : ''}${priceText(p)}, ${escapeHtml(comparison)}${observation ? ' · ' + escapeHtml(observation) : ''}">
    <div class="product-art">${productImage(p)}${catalogTile ? `<span class="card-focus-key" aria-hidden="true">${category} · ${escapeHtml(p.color || 'Color not listed')} · ${audience}</span>` : `<span class="product-badge">${escapeHtml(offer)}</span>`}${photoAttributes(p)}</div>
    <div class="product-info"><div>
      ${catalogTile ? '' : `<div class="eyebrow product-classification">
        <span class="product-category" title="${category}">${catalogIcon(categoryIcons[p.category])}<span class="classification-label">${category}</span></span>
        <span class="product-audience" title="${audience}">${catalogIcon(audienceIcons[p.audience])}<span class="classification-label">${audience}</span></span>
      </div>`}
      <h3>${escapeHtml(p.name)}</h3>${!catalogTile && metadata ? `<p class="product-meta">${escapeHtml(metadata)}</p>` : ''}</div>${featured ? `<div class="picks-card-bottom">${price}<span class="picks-card-action" aria-hidden="true">See shoe ↗</span></div>` : price}</div>
  </a>`;
}

function todayLink() {
  const count = picksForDate().length;
  return `<a class="today-link" href="/today" data-link><strong>View today’s picks</strong>
    ${count ? `<span class="today-link-count">${count} ${count === 1 ? 'pair' : 'pairs'}</span>` : ''}</a>`;
}

function catalogIntro(state) {
  const category = ['Running', 'Outdoor', 'Everyday'].includes(state.category) ? `${state.category} shoes` : state.category;
  const brand = state.brands.length === 1 && state.brands[0] !== 'Unspecified' ? state.brands[0] : null;
  const title = state.budget ? `${brand ?? 'Shoes'} under $${state.budget}` : brand ?? category ?? 'Shoe deals';
  return `<section class="catalog-intro wrap"><h1${brand || state.budget ? '' : ' class="sr-only"'}>${brand ? brandIcon(brand) + ' ' : ''}${escapeHtml(title)}</h1></section>`;
}

function timerTiles(now) {
  return nextPicksCountdown(now).split(':').map((value, index) => `<span class="picks-time-tile" data-time-unit="${['hours', 'minutes', 'seconds'][index]}"><span class="picks-time-current">${value}</span><span class="picks-time-next">${value}</span></span>`).join('');
}

function picksPage() {
  const returnUrl = '/today';
  const now = Date.now();
  const todaysPicks = picksForDate(now);
  const prices = todaysPicks.map(p => p.price).filter(Number.isFinite);
  const count = todaysPicks.length;
  return `<section class="picks-page wrap">
    <div class="picks-panel"><div class="picks-lead"><div><h1>Today’s picks</h1>
      ${count ? `<p>${count} ${count === 1 ? 'pair' : 'pairs'}${prices.length ? ` from ${money(Math.min(...prices))}` : ''}</p>` : ''}
      </div><div class="picks-lead-actions"><div class="picks-timer" data-picks-day="${picksDay(now)}" role="timer" aria-live="off"><span>Next picks in</span><span class="picks-timer-display" aria-hidden="true">${timerTiles(now)}</span><span class="sr-only picks-timer-text">${nextPicksCountdown(now)} until the next picks selection at midnight UTC</span></div><a href="/deals" data-link>All deals <span aria-hidden="true">→</span></a></div></div>
      ${todaysPicks.length ? `<div class="product-grid picks-grid">${todaysPicks.map(product => productCard(product, returnUrl, { featured: true })).join('')}</div>` : '<div class="picks-empty">The shortlist is being refreshed. <a href="/deals" data-link>Browse all deals ↗</a></div>'}
    </div>
  </section>`;
}

function homePickSelection(edition) {
  const params = new URLSearchParams(location.search);
  const audience = audiences.find(a => a.toLowerCase() === params.get('pickFor')) || '';
  const budget = budgets.find(n => String(n) === params.get('pickUnder')) || 0;
  const matches = edition.filter(p => (!audience || p.audience === audience) && (!budget || p.price < budget));
  return { audience, budget, matches };
}

function homePickGrid({ audience, budget, matches }) {
  const returnUrl = location.pathname + location.search + '#home-picks';
  if (matches.length) return `<div class="product-grid picks-grid">${matches.map(p => productCard(p, returnUrl, { featured: true })).join('')}</div>`;
  const catalogUrl = stateUrl({ deals: true, audience, budget });
  return `<div class="home-empty"><h3>No picks match these filters today.</h3><a href="${escapeHtml(catalogUrl)}" data-link>Browse the catalog with these filters <span aria-hidden="true">→</span></a></div>`;
}

const pickCount = count => `${count} ${count === 1 ? 'pair' : 'pairs'}`;

function homePage() {
  const now = Date.now();
  const edition = picksForDate(now);
  const featured = edition[0];
  const selection = homePickSelection(edition);
  const date = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(now);
  return `<div class="home-page wrap">
    <section class="home-lead" aria-labelledby="home-title">
      <div class="home-intro"><h1 id="home-title">Find your next pair <em>for less.</em></h1>
        <p>We track discounted shoes on Amazon to help you stay within budget. Each pick shows the price we saw and the markdown or coupon behind it.</p>
        <div class="home-intro-links"><a class="home-shop-link" href="#home-picks">Shop today’s picks <span aria-hidden="true">↓</span></a><a href="/editorial-standard">How we choose deals</a></div>
      </div>
      ${featured ? `<a class="home-feature" href="/shoe/${featured.slug}?from=${encodeURIComponent(location.pathname + location.search)}" data-link>
        <span class="home-feature-label">Featured pair</span>
        <img src="${escapeHtml(featured.image)}" alt="" width="640" height="320" fetchpriority="high" decoding="async">
        <div class="home-feature-caption"><span><strong>${escapeHtml(featured.name)}</strong><small>${escapeHtml(offerLabel(featured))}</small></span><span class="home-feature-price">${priceText(featured)}${featured.couponPercent !== null ? '<small>before coupon</small>' : ''}</span></div>
      </a>` : ''}
    </section>
    <nav class="home-budgets" aria-label="Shop all deals by budget"><h2>Shop by budget</h2>
      <div class="home-price-tiers">${budgets.map(n => `<a href="/${n}" data-link><span>Under</span> <b>$${n}</b></a>`).join('')}</div>
      <a class="home-all-deals" href="/deals" data-link>All deals <span aria-hidden="true">→</span></a>
    </nav>
    <section class="home-picks" id="home-picks" tabindex="-1" data-edition="${picksDay(now)}" aria-labelledby="home-picks-title">
      <div class="home-picks-heading"><h2 id="home-picks-title">Today’s picks</h2><time datetime="${new Date(now).toISOString().slice(0,10)}">${date}</time></div>
      <form class="home-pick-filters" aria-label="Filter today’s picks">
        <fieldset><legend class="sr-only">Audience</legend>${['', ...audiences].map(a => `<label><input type="radio" name="pickFor" value="${a.toLowerCase()}"${selection.audience === a ? ' checked' : ''}><span>${a || 'All'}</span></label>`).join('')}</fieldset>
        <label class="home-budget-select">Budget <select name="pickUnder"><option value="">Any budget</option>${budgets.map(n => `<option value="${n}"${selection.budget === n ? ' selected' : ''}>Under $${n}</option>`).join('')}</select></label>
        <output class="home-pick-count" aria-live="polite">${pickCount(selection.matches.length)}</output>
      </form>
      <div id="home-pick-results">${homePickGrid(selection)}</div>
    </section>
  </div>`;
}

function budgetStrip(state) {
  return `<section class="budget-section wrap" aria-label="Shop by budget"><div class="section-intro"><div><span class="eyebrow accent">BROWSE BY PRICE</span><h2>Shop by budget<span class="heading-dot">.</span></h2></div><p>Based on observed prices.</p></div><div class="budget-grid">${budgets.map((n,i) => `<a class="budget-card budget-${i}${state.budget===n?' active':''}" href="${escapeHtml(stateUrl({...state, budget:n}))}" data-link><span>UNDER</span><strong>$${n}</strong><span class="budget-arrow" aria-hidden="true">↗</span></a>`).join('')}</div></section>`;
}

function listingBudgets(state) {
  return `<nav class="listing-budgets wrap" aria-label="Shop by budget"><span>Shop by budget</span><div class="listing-budget-links">${budgets.map(n => `<a href="${escapeHtml(stateUrl({...state, budget:n}))}" data-link${state.budget===n?' aria-current="page"':''}>Under $${n}</a>`).join('')}</div></nav>`;
}

function categoryStrip(state) {
  const icons = ['✳','↗','☼','〰','⌁','♢','✦'];
  return `<section class="categories wrap" aria-label="Shop by category"><div class="section-intro"><div><span class="eyebrow accent">BROWSE CATEGORIES</span><h2>Find your lane<span class="heading-dot">.</span></h2></div></div><div class="category-grid">${categories.map((c,i)=>`<a href="${escapeHtml(stateUrl({...state, category:c}))}" data-link class="category-card category-${i}${state.category===c?' active':''}"><span class="category-icon" aria-hidden="true">${icons[i]}</span><strong>${c}</strong><span class="category-arrow" aria-hidden="true">↗</span></a>`).join('')}</div></section>`;
}

const audienceOptions = [
  { value: null, label: 'Everyone', icon: audienceIcons.Everyone },
  ...audiences.map(label => ({ value: label, label, icon: audienceIcons[label] }))
];
const categoryOptions = [
  { value: null, label: 'All categories', compactLabel: 'Category', icon: categoryIcons.all },
  ...categories.map(label => ({ value: label, label, icon: categoryIcons[label] }))
];

function catalogIcon(illustration) {
  return illustration ? `<span class="catalog-icon" aria-hidden="true">${illustration}</span>` : '';
}

const brandDealCounts = new Map();
for (const product of products) {
  if (!product.deal || !product.image) continue;
  const brand = product.brand.trim().toLowerCase();
  brandDealCounts.set(brand, (brandDealCounts.get(brand) ?? 0) + 1);
}
const rankedBrands = brands.filter(brand => brandMarks.has(brand.toLowerCase()))
  .sort((a, b) => brandDealCounts.get(b.toLowerCase()) - brandDealCounts.get(a.toLowerCase()))
  .slice(0, 5);
const featuredBrands = new Set(['asics', 'brooks', 'dc shoes', 'reebok', 'skechers', 'steve madden', 'under armour', 'vans']);
const popularBrands = brands.filter(brand => rankedBrands.includes(brand) || featuredBrands.has(brand.toLowerCase()));
const otherBrands = brands.filter(brand => brand !== 'Unspecified' && !popularBrands.includes(brand));
if (brands.includes('Unspecified')) otherBrands.push('Unspecified');
const brandLabel = brand => brand === 'Unspecified' ? 'Brand not listed' : brand;
const brandSearchKey = text => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

function brandMenu(selected) {
  const single = selected.length === 1 ? selected[0] : null;
  const label = single ? brandLabel(single) : selected.length ? `${selected.length} brands` : 'All brands';
  const groups = [popularBrands, otherBrands].map((group, index) => {
    const choices = group.map(brand => `<label class="brand-choice" data-brand-key="${escapeHtml(brandSearchKey(brandLabel(brand)))}">
      ${catalogIcon(brandIcon(brand))}<span>${escapeHtml(brandLabel(brand))}</span>
      <input type="checkbox" value="${escapeHtml(brand)}"${selected.includes(brand) ? ' checked' : ''}></label>`).join('');
    return `<div role="group" aria-labelledby="brand-group-${index}"><p class="filter-section" id="brand-group-${index}">${index ? 'More brands' : 'Popular brands'}</p>${choices}</div>`;
  }).join('');
  return `<details class="filter-menu" id="brand-filter"><summary aria-label="Brands: ${escapeHtml(label)}">${single ? catalogIcon(brandIcon(single)) : ''}<strong>${escapeHtml(label)}</strong><span class="filter-chevron" aria-hidden="true"></span></summary>
    <div class="filter-options brand-panel"><div class="brand-tools">
      <input class="brand-search" type="search" aria-label="Search brands" placeholder="Search brands" autocomplete="off">
      <button type="button" class="brand-clear" aria-label="Clear selected brands"${selected.length ? '' : ' disabled'}>Clear</button>
    </div><div class="brand-list">${groups}<p class="brand-empty" role="status" hidden>No matching brands</p></div></div></details>`;
}

function searchBrandOptions(input) {
  const menu = input.closest('#brand-filter');
  const key = brandSearchKey(input.value.trim());
  let total = 0;
  for (const group of menu.querySelectorAll('[role="group"]')) {
    let matches = 0;
    for (const row of group.querySelectorAll('.brand-choice')) {
      row.hidden = !row.dataset.brandKey.includes(key);
      if (!row.hidden) matches++;
    }
    group.querySelector('.filter-section').hidden = !matches;
    total += matches;
  }
  menu.querySelector('.brand-empty').hidden = total > 0;
  menu.querySelector('.brand-list').scrollTop = 0;
}

function applyBrandChoices(menu) {
  const state = readState(location);
  state.brands = Array.from(menu.querySelectorAll('input[type=checkbox]:checked'), input => input.value);
  history.pushState(null, '', stateUrl(state));
  render({ highlightFilter: 'brand-filter' });
}

function filterMenu(id, label, options, selected, state, key, neutralLabel = null) {
  const active = options.find(option => option.value === selected)
    ?? (selected && (key === 'material' || key === 'size') ? { label: selected } : options[0]);
  const shown = neutralLabel && active === options[0] ? neutralLabel : active.label;
  const summaryLabel = neutralLabel ? ` aria-label="${escapeHtml(label)}${key === 'sort' ? ' sort' : ''}: ${escapeHtml(active.label)}"` : '';
  const renderOption = option => {
    const current = option.value === selected;
    const href = escapeHtml(stateUrl({ ...state, [key]: option.value }));
    const section = option.section ? `<p class="filter-section">${escapeHtml(option.section)}</p>` : '';
    const sizeStep = option.fitSize ? ` data-fit-size="${option.fitSize}" aria-label="${escapeHtml(option.label)}" title="${escapeHtml(option.label)}" hidden` :
      key === 'size' && option.value ? ` data-size-number="${option.value}" aria-expanded="false"` : '';
    const content = option.swatch
      ? `<span class="color-swatch" aria-hidden="true" style="--swatch:${option.swatch}"></span><span class="sr-only">${escapeHtml(option.label)}</span>`
      : `${catalogIcon(option.icon)}${escapeHtml(option.fitShort ?? option.label)}<span aria-hidden="true">${current ? '✓' : ''}</span>`;
    return `${section}<a href="${href}" data-link${sizeStep}${option.swatch ? ` class="color-choice" title="${escapeHtml(option.label)}"` : ''}${current ? ' aria-current="true"' : ''}>${content}</a>`;
  };
  const links = key === 'size' ? options.filter(option => !option.fitSize).map(option => {
    if (!option.value) return renderOption(option) + '<p class="size-hint">Only sizes with an observed deal price. Hold a size to choose a width.</p>';
    const fits = options.filter(fit => fit.fitSize === option.value).map(renderOption).join('');
    return `<div class="size-choice">${renderOption(option)}<div class="size-fits">${fits}</div></div>`;
  }).join('') : options.map(renderOption).join('');
  const selectedIcon = active.icon && (active.value !== null || key === 'audience') ? ' data-selected' : '';
  return `<details class="filter-menu" id="${id}"><summary${summaryLabel}${selectedIcon}>${active.swatch ? `<span class="color-swatch" aria-hidden="true" style="--swatch:${active.swatch}"></span>` : catalogIcon(active.icon)}<span class="filter-label">${label}</span><strong${active.swatch ? ' class="sr-only"' : ''}><span class="filter-full">${escapeHtml(shown)}</span><span class="filter-compact">${escapeHtml(active.compactLabel ?? shown)}</span></strong><span class="filter-chevron" aria-hidden="true"></span></summary><div class="filter-options" aria-label="${label} options">${links}</div></details>`;
}

function pageUrl(page) {
  const params = new URLSearchParams(location.search);
  if (page === 1) params.delete('page');
  else params.set('page', page);
  if (!params.size && location.pathname === '/') return '/deals';
  return location.pathname + (params.size ? '?' + params.toString() : '');
}

function pagination(page, pageCount) {
  if (pageCount <= 1) return '';
  const links = [];
  let previous = 0;
  for (let number = 1; number <= pageCount; number++) {
    if (number !== 1 && number !== pageCount && Math.abs(number - page) > 1) continue;
    if (number - previous > 1) links.push('<li class="page-gap" aria-hidden="true">…</li>');
    const current = number === page ? ' aria-current="page"' : '';
    links.push(`<li><a href="${escapeHtml(pageUrl(number))}" data-link aria-label="Page ${number}"${current}>${number}</a></li>`);
    previous = number;
  }
  return `<nav class="pagination" aria-label="Catalog pages">
    ${page > 1 ? `<a href="${escapeHtml(pageUrl(page - 1))}" rel="prev" data-link><span aria-hidden="true">←</span> Previous</a>` : ''}
    <ul>${links.join('')}</ul>
    ${page < pageCount ? `<a href="${escapeHtml(pageUrl(page + 1))}" rel="next" data-link>Next <span aria-hidden="true">→</span></a>` : ''}
  </nav>`;
}

const searchIcon = "<svg viewBox=\"0 0 20 20\" width=\"16\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" aria-hidden=\"true\"><circle cx=\"8.5\" cy=\"8.5\" r=\"5.6\"/><path d=\"m13 13 4 4\"/></svg>";

function catalogSearch(query, filtered) {
  const label = filtered ? 'Search these results' : 'Search shoes';
  return `<form id="catalog-search" class="catalog-search" role="search" aria-label="Catalog search">
    <button type="submit" aria-label="Submit search">${searchIcon}</button>
    <input type="search" name="q" aria-label="${label}" placeholder="${filtered ? 'Search results' : label}" value="${escapeHtml(query)}" enterkeyhint="search" autocomplete="off">
    <button class="search-close" type="button" aria-label="Close search">×</button>
  </form>`;
}

function guideExamples(items) {
  if (!items.length) return '<p>No shoe cards on this page.</p>';
  const groups = [
    ['Category', 'category', value => catalogIcon(categoryIcons[value])],
    ['Audience', 'audience', value => catalogIcon(audienceIcons[value])],
    ['Color', 'color', value => {
      const swatch = colorwaySwatch(value);
      return `<span class="color-swatch" aria-hidden="true"${swatch ? ` style="--swatch:${swatch.background}"` : ''}></span>`;
    }]
  ];
  return groups.map(([heading, field, icon]) => {
    const values = [...new Set(items.map(item => item[field]?.trim() || 'Color not listed'))];
    const examples = field === 'color' ? values.slice(0, 5) : values;
    const entries = examples.map(value => `<li>${icon(value)}<span>${escapeHtml(value)}</span></li>`);
    return `<section class="guide-group"><h3>${heading}</h3><ul>${entries.join('')}</ul></section>`;
  }).join('');
}

function catalog(state, listing, animate = false) {
  const { items, total, page, pageCount, first, last } = listing;
  const returnUrl = pageUrl(page);
  const summary = pageCount > 1 ? `${first}–${last} of ${total} deals` : `${total} ${total === 1 ? 'deal' : 'deals'} found`;
  const filtered = Boolean(state.budget || state.brands.length || state.category || state.audience || state.size || state.color || state.material || state.lightning || state.offerType !== 'all');
  const hasSelection = filtered || state.query || state.sort !== 'featured';
  const filterScope = state.query ? { ...state, query: '' } : state;
  const discountActive = state.sort.startsWith('discount-');
  const nextDiscountSort = state.sort === 'discount-desc' ? 'discount-asc' : state.sort === 'discount-asc' ? 'featured' : 'discount-desc';
  const discountDirection = state.sort === 'discount-desc' ? '↓' : state.sort === 'discount-asc' ? '↑' : '↕';
  const discountAction = state.sort === 'discount-desc' ? 'Discount: biggest first. Sort smallest first' : state.sort === 'discount-asc' ? 'Discount: smallest first. Clear discount sorting' : 'Sort by biggest discount first';
  return `${catalogIntro(state)}<section class="shop-section wrap${animate ? ' is-entering' : ''}" id="shop">
  <div class="toolbar"><div class="filter-controls">
    ${filterMenu('budget-filter', 'Budget', [{value:null,label:'Any budget'}, ...budgets.map(n => ({value:n,label:`Under $${n}`}))], state.budget, state, 'budget')}
    ${filterMenu('category-filter', 'Category', categoryOptions, state.category, state, 'category')}
    ${filterMenu('audience-filter', 'For', audienceOptions, state.audience, state, 'audience')}
    ${brandMenu(state.brands)}
    ${filterMenu('size-filter', 'Size', [{value:null,label:'Any size'}, ...sizeOptions(filterScope)], state.size, state, 'size')}
    ${filterMenu('color-filter', 'Color', [{value:null,label:'Any color'}, ...colors.map(color => ({value:color,label:color,swatch:colorSwatches[color]}))], state.color, state, 'color')}
    ${filterMenu('material-filter', 'Material', [{value:null,label:'Any material'}, ...availableMaterials(filterScope).map(material => ({value:material,label:material}))], state.material, state, 'material')}
  ${hasSelection ? '<a class="clear-filters" href="/deals" data-link>Clear filters</a>' : '<span class="clear-filters clear-filters-placeholder" aria-hidden="true">Clear filters</span>'}
  </div>
  <div class="icon-guide">
    <button class="guide-trigger" type="button" popovertarget="icon-guide-panel">${catalogIcon(categoryIcons.Sneakers)} Icon guide</button>
    <section id="icon-guide-panel" popover aria-label="Icon guide">
      <button type="button" class="guide-close" popovertarget="icon-guide-panel" popovertargetaction="hide" aria-label="Close icon guide">×</button>
      <h2>Shoe card icons</h2>
      <div class="guide-examples">${guideExamples(items)}</div>
    </section>
  </div></div>
  <div class="results-line">${todayLink()}<p class="results-summary" tabindex="-1">${summary}</p>${catalogSearch(state.query, filtered)}<div class="results-actions"><button class="search-toggle" type="button" aria-controls="catalog-search" aria-expanded="false" aria-label="Search shoes">${searchIcon}</button>${filterMenu('price-sort', 'Price', [{value:'featured',label:'Default'},{value:'price-asc',label:'Low to high',compactLabel:'Price ↑'},{value:'price-desc',label:'High to low',compactLabel:'Price ↓'}], state.sort.startsWith('price-') ? state.sort : 'featured', state, 'sort', 'Price')}<button type="button" class="discount-sort-button${discountActive ? ' active' : ''}" id="discount-sort-button" data-link data-href="${escapeHtml(stateUrl({...state, sort: nextDiscountSort}))}" aria-pressed="${discountActive}" aria-label="${discountAction}">Discount <span aria-hidden="true">${discountDirection}</span></button>${filterMenu('offer-filter', 'Offer type', [
    { value: 'all', label: 'All deals', compactLabel: 'Offers' },
    { value: 'coupon', label: 'With coupons', compactLabel: 'Coupons' },
    { value: 'reference', label: 'Below reference price', compactLabel: 'Price cut' }
  ], state.offerType, state, 'offerType', 'Offer type')}</div></div>

  ${items.length ? `<div class="product-grid">${items.map(p => productCard(p, returnUrl, { catalogTile: true })).join('')}</div>` : `<div class="empty-state"><h3>No deals found</h3><p>Try another search or adjust your filters.</p><a href="${filtered && state.query ? '/?q=' + encodeURIComponent(state.query) : '/deals'}" data-link class="button primary-button">${filtered && state.query ? 'Search all deals' : 'Browse all deals'}</a></div>`}
  ${pagination(page, pageCount)}
  </section>`;
}

function promo() {
  return `<section class="promo wrap"><div><span class="eyebrow">EXPLORE THE CATALOG</span><h2>Find more shoes.</h2><p>Browse the full collection by category and observed price.</p><a class="button dark-button" href="/deals" data-link>Browse shoes ↗</a></div><div class="promo-art"><span>keep<br>looking ✳</span></div></section>`;
}

function productOptions(p) {
  const sizeGroups = new Map();
  for (const size of p.sizes) {
    const match = /^(\d{1,2}(?:\.\d)?)(?:\s+(.*))?$/.exec(size);
    const suffix = match?.[2] || '';
    const group = /^Women\/\d{1,2}(?:\.\d)? Men$/.test(suffix) ? 'Women / Men' : suffix || 'Standard';
    if (!sizeGroups.has(group)) sizeGroups.set(group, []);
    sizeGroups.get(group).push({ value: size, number: match ? Number(match[1]) : null });
  }
  const sizeMarkup = p.sizes.length ? [...sizeGroups].map(([group, entries]) => {
    const byNumber = new Map(entries.filter(entry => entry.number !== null).map(entry => [entry.number, entry.value]));
    const numbers = [...byNumber.keys()].sort((a, b) => a - b);
    const cells = [];
    if (numbers.length) {
      const first = numbers[0], last = numbers.at(-1);
      const genderPair = group === 'Women / Men' ? /^(\d{1,2}(?:\.\d)?) Women\/(\d{1,2}(?:\.\d)?) Men$/.exec(entries[0].value) : null;
      const difference = genderPair ? Number(genderPair[1]) - Number(genderPair[2]) : 0;
      for (let half = Math.round(first * 2); half <= Math.round(last * 2); half++) {
        const number = half / 2;
        const value = byNumber.get(number);
        const label = group === 'Women / Men' ? `${number} / ${number - difference}` : `${number}`;
        cells.push(`<li class="size-cell${value ? '' : ' is-unavailable'}" aria-label="${escapeHtml(value ? `${value}, recorded` : `${group === 'Standard' ? '' : `${group} `}${label}, not recorded`)}">${escapeHtml(label)}</li>`);
      }
    }
    for (const entry of entries.filter(item => item.number === null)) {
      cells.push(`<li class="size-cell" aria-label="${escapeHtml(`${entry.value}, recorded`)}">${escapeHtml(entry.value)}</li>`);
    }
    return `<div class="size-group"><h4>${escapeHtml(group)}</h4><ul class="size-cells">${cells.join('')}</ul></div>`;
  }).join('') : '<p class="size-unverified">Sizes were not recorded for this pair.</p>';
  const values = [
    ['Color', p.color || 'Not verified'],
    ['Material', p.materials.join(', ') || 'Not verified']
  ];
  return `<section class="detail-sizes" aria-label="Observed sizes"><div class="size-heading"><h3>${p.offerVariant ? 'Size at observed price' : 'Sizes observed'}</h3>${p.sizes.length ? '<span>Outlined: recorded · Gray: not recorded</span>' : ''}</div>${sizeMarkup}${!p.offerVariant && p.sizes.length ? '<p class="option-note">Amazon may charge a different price for each size.</p>' : ''}</section><div class="product-options">${values.map(([label, value]) => `<div><span>${label}</span><strong>${escapeHtml(value)}</strong></div>`).join('')}</div><p class="option-note">${p.metadataDate ? `Options observed on ${escapeHtml(p.metadataDate)}.` : 'Options have not been verified.'} Check current availability on Amazon.</p>`;
}

function productDetail(slug) {
  const p = products.find(item=>item.slug===slug && item.deal && item.image);
  if (!p) return `<section class="wrap missing"><h1>We couldn't find that shoe.</h1><p>Explore the collection for another favorite.</p><a class="button primary-button" href="/deals" data-link>Shop all shoes ↗</a></section>`;
  const from = new URLSearchParams(location.search).get('from');
  let back = '/deals';
  if (from) {
    try {
      const returnUrl = new URL(from, location.origin);
      if (returnUrl.origin === location.origin) {
        const href = returnUrl.pathname + returnUrl.search + returnUrl.hash;
        if (new URL(href, location.origin).origin === location.origin) back = href;
      }
    } catch {
      // An invalid return URL keeps the catalog fallback.
    }
  }
  document.title = `${p.name} | ShoesUnder`;
  return `<section class="wrap detail"><div class="breadcrumbs"><a href="${escapeHtml(back)}" data-link>Shop</a><span> / </span><a href="/category/${p.category.toLowerCase()}" data-link>${escapeHtml(p.category)}</a><span> / </span>${escapeHtml(p.name)}</div><div class="detail-layout"><div class="detail-art">${productImage(p, true)}<span class="detail-art-label">${escapeHtml(offerLabel(p))}</span></div><div class="detail-copy"><span class="eyebrow accent">${escapeHtml(p.category.toUpperCase())} · ${escapeHtml(p.audience.toUpperCase())}</span><h1>${escapeHtml(p.name)}</h1><div class="detail-price">${priceMarkup(p)}${p.couponPercent !== null ? '<span class="coupon-instruction">Clip on Amazon</span>' : ''}</div><p class="offer-note">${escapeHtml(offerNote(p))}.</p><div class="detail-rule"></div><h2>Product information</h2><p>Check Amazon for the current price, coupon terms, and eligible sizes or colors.</p><div class="detail-facts"><div><span>Brand</span><strong class="fact-with-icon">${brandIcon(p.brand)} ${escapeHtml(p.brand)}</strong></div><div><span>Audience</span><strong class="fact-with-icon">${catalogIcon(audienceIcons[p.audience])} ${escapeHtml(p.audience)}</strong></div><div><span>ASIN</span><button type="button" class="asin-trigger" aria-expanded="false" aria-controls="asin-action" aria-label="Show copy option for ASIN ${escapeHtml(p.asin)}">${escapeHtml(p.asin)} ▾</button><button type="button" id="asin-action" data-asin="${escapeHtml(p.asin)}" hidden>Copy ASIN</button><span class="asin-status" role="status"></span></div></div>${productOptions(p)}<div class="detail-actions">
      <a class="detail-retailer-link" href="${escapeHtml(p.productUrl)}" target="_blank" rel="noopener noreferrer">View on Amazon <span aria-hidden="true">&#8599;</span></a>
      <a class="detail-back-link" href="${escapeHtml(back)}" data-link><span aria-hidden="true">&#8592;</span> Back to deals</a>
    </div></div></div></section><section class="wrap related"><div class="section-intro"><div><h2>More deals</h2></div></div><div class="product-grid">${products.filter(item=>item.deal&&item.image&&item.category===p.category&&item.slug!==p.slug).slice(0,4).map(item=>productCard(item,back)).join('')}</div></section>`;
}

function settleDetailImage(image) {
  if (image?.matches?.('.detail-art img') && !image.closest?.('.detail.is-opening')) image.classList.add('is-settling');
}

function refreshFilterToolbar(header, toolbar, selectedMenu) {
  // Keep the selected panel attached so it can fold shut while the results update.
  for (const next of toolbar.querySelectorAll('.filter-menu')) {
    if (next.id === selectedMenu.id) {
      selectedMenu.querySelector('summary').replaceWith(next.querySelector('summary'));
      if (selectedMenu.id === 'brand-filter') {
        selectedMenu.querySelector('.brand-clear').disabled = next.querySelector('.brand-clear').disabled;
        continue;
      }
      selectedMenu.querySelector('.filter-options').replaceChildren(...next.querySelector('.filter-options').childNodes);
      selectedMenu.open = false;
    } else {
      header.querySelector(`#${next.id}`).replaceWith(next);
    }
  }
  header.querySelector('.clear-filters').replaceWith(toolbar.querySelector('.clear-filters'));
  header.querySelector('.guide-examples').replaceWith(toolbar.querySelector('.guide-examples'));
  toolbar.remove();
}

function render({ animateCatalog = false, openingDetail = false, openingOffset = -24, highlightFilter = null, revealClear = false } = {}) {
  clearPress();
  hidePhotoTooltip();
  const state = readState(location);
  const headerControls = document.querySelector('#header-controls');
  const selectedMenu = highlightFilter && headerControls?.querySelector?.(`#${highlightFilter}[open]`);
  if (!selectedMenu) headerControls?.replaceChildren?.();
  if (state.path.startsWith('/shoe/')) {
    app.innerHTML = productDetail(decodeURIComponent(state.path.split('/')[2] || ''));
    if (openingDetail) {
      const detail = app.querySelector?.('.detail');
      detail?.style?.setProperty('--detail-entry-x', `${openingOffset}px`);
      detail?.classList.add('is-opening');
    }
    const image = app.querySelector?.('.detail-art img');
    const imagePath = image?.getAttribute?.('src');
    if (openingDetail && /^\/assets\/products\/[A-Z0-9]{10}\.jpg$/.test(imagePath ?? '')) {
      app.querySelector?.('.detail-art')?.style?.setProperty('--detail-trail-image', `url("${imagePath}")`);
    }
    if (!openingDetail && image?.complete && image.naturalWidth) settleDetailImage(image);
    const shoe = app.querySelector?.('.detail-layout');
    if (shoe) requestAnimationFrame(() => {
      if (!shoe.isConnected) return;
      const headerHeight = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0;
      const top = window.scrollY + shoe.getBoundingClientRect().top - headerHeight;
      window.scrollTo({ top, behavior: 'instant' });
    });
  }
  else if (isHomePage(location)) {
    document.title = 'ShoesUnder — Shoe deals by budget';
    app.innerHTML = homePage();
  }
  else if (state.path === '/today') {
    document.title = 'Today’s picks | ShoesUnder';
    app.innerHTML = picksPage();
  }
  else {
    const requestedPage = new URLSearchParams(location.search).get('page');
    const listing = paginateProducts(distinctOffers(filterProducts(state)), requestedPage);
    if (requestedPage !== null && (listing.page === 1 || requestedPage !== String(listing.page))) {
      history.replaceState(history.state, '', pageUrl(listing.page) + location.hash);
    }
    document.title = listing.page > 1 ? `Page ${listing.page} | ShoesUnder` : 'Shop shoes | ShoesUnder';
    app.innerHTML = catalog(state, listing, animateCatalog);
    const toolbar = app.querySelector?.('.toolbar');
    if (selectedMenu) refreshFilterToolbar(headerControls, toolbar, selectedMenu);
    else if (toolbar) headerControls?.append?.(toolbar);
    if (highlightFilter) document.getElementById?.(highlightFilter)?.classList.add('is-changed');

    if (revealClear) headerControls?.querySelector?.('.clear-filters')?.classList.add('is-new');
  }
  const status = document.getElementById?.('catalog-status');
  const summary = app.querySelector?.('.results-summary')?.textContent;
  const announcement = summary && state.query ? `${summary} for “${state.query}”` : summary || '';
  if (status && status.textContent !== announcement) status.textContent = announcement;
  animatePage(app, state.path, animateCatalog);
  document.dispatchEvent?.(new Event('catalog-rendered'));
}

function navigate(url, { card = null, highlightFilter = null, revealClear = false } = {}) {
  const openingDetail = Boolean(card && url.startsWith('/shoe/'));
  const bounds = card?.getBoundingClientRect?.();
  const openingOffset = bounds && bounds.left + bounds.width / 2 >= window.innerWidth / 2 ? 24 : -24;
  history.pushState(null, '', url);
  render({ animateCatalog: !location.pathname.startsWith('/shoe/'), openingDetail, openingOffset, highlightFilter, revealClear });
  if (!location.pathname.startsWith('/shoe/') || !app.querySelector('.detail-layout')) {
    scrollTo({ top: 0, behavior: 'instant' });
  }
}

let searchTimer;
let editingSearch = false;

function setSearchExpanded(form, expanded, animate = false) {
  const row = form.closest('.results-line');
  const toggle = row.querySelector('.search-toggle');
  const origin = toggle.getBoundingClientRect().left - row.getBoundingClientRect().left;
  row.classList.toggle('search-expanded', expanded);
  toggle.setAttribute('aria-expanded', String(expanded));
  if (expanded) {
    if (animate && window.Motion && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const right = Math.max(0, row.clientWidth - origin - toggle.offsetWidth);
      window.Motion.animate(form, { clipPath: [`inset(0 ${right}px 0 ${origin}px round 10px)`, 'inset(0 0px 0 0px round 10px)'] }, { duration: 0.2, ease: 'easeOut' });
    }
    form.elements.q.focus({ preventScroll: true });
  } else toggle.focus({ preventScroll: true });
}

document.addEventListener('click', event => {
  const button = event.target.closest?.('.search-toggle, .search-close');
  if (!button) return;
  const form = button.closest('.results-line').querySelector('.catalog-search');
  setSearchExpanded(form, button.matches('.search-toggle'), true);
});
document.addEventListener('keydown', event => {
  const form = event.target.closest?.('.search-expanded .catalog-search');
  if (event.key === 'Escape' && form) {
    event.preventDefault();
    setSearchExpanded(form, false);
  }
});

function applySearch(input, keepFocus) {
  clearTimeout(searchTimer);
  if (!input.isConnected) return;
  const url = new URL(location.href);
  const query = input.value.trim();
  if ((url.searchParams.get('q') || '') === query) return;
  if (query) url.searchParams.set('q', query);
  else url.searchParams.delete('q');
  url.searchParams.delete('page');
  if (isHomePage(url)) url.pathname = '/deals';
  const value = input.value;
  const caret = input.selectionStart;
  const expanded = !!input.closest('.search-expanded');
  if (editingSearch) history.replaceState(null, '', url);
  else history.pushState(null, '', url);
  render();
  editingSearch = keepFocus;
  if (keepFocus) {
    const next = document.querySelector('.catalog-search input');
    if (expanded) setSearchExpanded(next.form, true);
    next.value = value;
    next.focus({ preventScroll: true });
    next.setSelectionRange(caret, caret);
  }
}

document.addEventListener('input', event => {
  const input = event.target;
  if (input.matches?.('.brand-search')) { searchBrandOptions(input); return; }
  if (!input.matches?.('.catalog-search input') || event.isComposing) return;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => applySearch(input, document.activeElement === input), 180);
});
document.addEventListener('change', event => {
  const form = event.target.closest?.('.home-pick-filters');
  if (form) {
    const url = new URL(location.href);
    for (const key of ['pickFor', 'pickUnder']) {
      const value = form.elements[key].value;
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    history.pushState(null, '', url);
    const featured = app.querySelector('.home-feature');
    if (featured) featured.search = new URLSearchParams({ from: url.pathname + url.search });
    const selection = homePickSelection(picksForDate());
    document.getElementById('home-pick-results').innerHTML = homePickGrid(selection);
    form.querySelector('output').textContent = pickCount(selection.matches.length);
    return;
  }
  if (event.target.matches?.('.brand-choice input')) applyBrandChoices(event.target.closest('#brand-filter'));
});
document.addEventListener('submit', event => {
  if (!event.target.matches('.catalog-search')) return;
  event.preventDefault();
  applySearch(event.target.elements.q, false);
  editingSearch = false;
  const expanded = document.querySelector('.search-expanded .catalog-search');
  if (expanded) setSearchExpanded(expanded, false);
  document.querySelector('.results-summary')?.focus({ preventScroll: true });
});
document.addEventListener('focusout', event => {
  if (event.target.matches?.('.catalog-search input')) editingSearch = false;
});

let photoTooltip = null;
function hidePhotoTooltip() {
  photoTooltip?.remove();
  photoTooltip = null;
}

function revealAsinAction(trigger) {
  trigger.setAttribute('aria-expanded', 'true');
  trigger.nextElementSibling.hidden = false;
}

let asinHold;
function cancelAsinHold() { clearTimeout(asinHold); }
document.addEventListener('pointerdown', event => {
  const trigger = event.target.closest?.('.asin-trigger');
  cancelAsinHold();
  if (trigger && event.button === 0) asinHold = setTimeout(() => revealAsinAction(trigger), 450);
});
document.addEventListener('pointerout', event => {
  if (event.target.matches?.('.asin-trigger')) cancelAsinHold();
});
window.addEventListener('pointerup', cancelAsinHold);
window.addEventListener('pointercancel', cancelAsinHold);
document.addEventListener('contextmenu', event => {
  const trigger = event.target.closest?.('.asin-trigger');
  if (trigger) { event.preventDefault(); revealAsinAction(trigger); }
});
document.addEventListener('click', async event => {
  const trigger = event.target.closest?.('.asin-trigger');
  if (trigger) revealAsinAction(trigger);
  const action = event.target.closest?.('#asin-action');
  if (!action) return;
  try {
    await navigator.clipboard.writeText(action.dataset.asin);
    action.nextElementSibling.textContent = 'ASIN copied';
  } catch {
    action.nextElementSibling.textContent = 'Copy blocked. Check clipboard access.';
  }
});

document.addEventListener('pointerover', e => {
  if (e.pointerType === 'touch') return;
  const icon = e.target.closest?.('.photo-attributes [data-help]');
  if (!icon || icon.contains(e.relatedTarget)) return;
  hidePhotoTooltip();
  // Mount outside the clipped photo so the label can sit above its top edge.
  photoTooltip = document.createElement('div');
  photoTooltip.className = 'photo-tooltip';
  photoTooltip.setAttribute('aria-hidden', 'true');
  photoTooltip.textContent = icon.dataset.help;
  document.body.append(photoTooltip);
  const right = icon.getBoundingClientRect().right;
  photoTooltip.style.left = `${window.scrollX + Math.max(4, right - photoTooltip.offsetWidth)}px`;
  photoTooltip.style.top = `${window.scrollY + icon.closest('.product-art').getBoundingClientRect().top - 6}px`;
});
window.addEventListener('resize', hidePhotoTooltip);
window.addEventListener('blur', hidePhotoTooltip);

document.addEventListener('touchstart', e => {
  if (activePress?.source === 'touch' && activePress.zoomed) return;
  if (e.touches.length !== 1) { clearPress(); return; }
  blockedCardClick = null;
  const target = holdTarget(e.target);
  if (!target) return;
  const touch = e.changedTouches[0];
  startPress('touch', touch.identifier, touch.clientX, touch.clientY, target);
  target.addEventListener('touchmove', movePhotoTouch, { passive: false });
}, { passive: true });
function movePhotoTouch(e) {
  if (activePress.zoomed) {
    if (e.cancelable) e.preventDefault();
    return;
  }
  const touch = e.touches[0];
  if (e.touches.length !== 1 || Math.hypot(touch.clientX - activePress.x, touch.clientY - activePress.y) > 12) clearPress();
}
function endPhotoTouch(e) {
  if (activePress?.source !== 'touch' || ![...e.changedTouches].some(item => item.identifier === activePress.id)) return;
  if (e.cancelable && activePress.zoomed && activePress.target.closest('.product-card')) e.preventDefault();
  clearPress();
}
document.addEventListener('touchend', endPhotoTouch);
document.addEventListener('touchcancel', endPhotoTouch);
document.addEventListener('pointerdown', e => {
  startSizeHold(e);
  if (e.pointerType === 'touch' || e.button !== 0 || e.isPrimary === false) return;
  const target = holdTarget(e.target);
  if (target) startPress('pointer', e.pointerId, e.clientX, e.clientY, target);
});
document.addEventListener('pointermove', e => {
  if (activePress?.source !== 'pointer' || e.pointerId !== activePress.id) return;
  if (!activePress.zoomed && Math.hypot(e.clientX - activePress.x, e.clientY - activePress.y) > 12) clearPress();
});
document.addEventListener('pointerout', e => {
  const size = e.target.closest?.('[data-size-number]');
  if (size && !size.contains(e.relatedTarget)) cancelSizeHold();
  if (photoTooltip) {
    const icon = e.target.closest?.('.photo-attributes [data-help]');
    if (icon && !icon.contains(e.relatedTarget)) hidePhotoTooltip();
  }
  if (activePress?.source === 'pointer' && !activePress.zoomed && e.pointerId === activePress.id && e.target === activePress.target) clearPress();
});
window.addEventListener('pointerup', e => {
  cancelSizeHold();
  if (activePress?.source === 'pointer' && e.pointerId === activePress.id) clearPress();
});
window.addEventListener('pointercancel', e => {
  cancelSizeHold();
  if (activePress?.source === 'pointer' && e.pointerId === activePress.id) clearPress();
});
window.addEventListener('blur', () => { cancelSizeHold(); clearPress(); });
window.addEventListener('scroll', () => {
  if (activePress?.source !== 'touch' || !activePress.zoomed) clearPress();
}, { passive: true });
document.addEventListener('contextmenu', e => {
  if (e.target.closest?.('[data-size-number]') && window.matchMedia?.('(pointer: coarse)').matches) e.preventDefault();
  if (holdTarget(e.target) && (activePress?.source === 'touch' || window.matchMedia?.('(pointer: coarse)').matches)) e.preventDefault();
});
document.addEventListener('dragstart', e => {
  if (holdTarget(e.target)) e.preventDefault();
});

function showSizeStep(menu, number = '', focus = false) {
  const panel = menu.querySelector('.filter-options');
  for (const choice of panel.querySelectorAll('.size-choice')) {
    const open = choice.firstElementChild.dataset.sizeNumber === number;
    choice.classList.toggle('is-expanded', open);
    choice.firstElementChild.setAttribute('aria-expanded', String(open));
    for (const fit of choice.querySelectorAll('[data-fit-size]')) fit.hidden = !open;
    if (open && focus) choice.querySelector('[data-fit-size]')?.focus({ preventScroll: true });
  }
}

let sizeHoldTimer;
let heldSize;
function cancelSizeHold() {
  clearTimeout(sizeHoldTimer);
}

function startSizeHold(e) {
  heldSize = null;
  const size = e.target.closest?.('[data-size-number]');
  if (!size || e.button !== 0) return;
  sizeHoldTimer = setTimeout(() => {
    if (!size.isConnected || !size.closest('.filter-menu').open) return;
    heldSize = size;
    showSizeStep(size.closest('.filter-menu'), size.dataset.sizeNumber);
  }, 400);
}

document.addEventListener('click', e => {
  if (blockedCardClick) {
    const blocked = blockedCardClick;
    blockedCardClick = null;
    if (Date.now() < blocked.until && e.target.closest?.('.product-card') === blocked.target) {
      e.preventDefault();
      return;
    }
  }
  if (heldSize && e.detail > 0) {
    heldSize = null;
    e.preventDefault();
    return;
  }
  for (const menu of document.querySelectorAll?.('.filter-menu[open]') ?? []) {
    if (!menu.contains(e.target)) menu.open = false;
  }
  if (e.target.closest('.brand-clear')) {
    const menu = e.target.closest('#brand-filter');
    for (const input of menu.querySelectorAll('input[type=checkbox]:checked')) input.checked = false;
    menu.querySelector('.brand-search').focus({ preventScroll: true });
    applyBrandChoices(menu);
    return;
  }
  const link = e.target.closest('a[data-link], button[data-link]');
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  const url = new URL(link.href || link.dataset.href, location.origin);
  if (url.origin !== location.origin || url.hash) return;
  e.preventDefault();
  const filter = link.closest('.filter-menu');
  const highlightFilter = filter?.id ?? (link.matches('.discount-sort-button') ? 'discount-sort-button' : null);
  const sourceIcon = filter ? link.querySelector('.catalog-icon') : null;
  const motionTime = sourceIcon?.getAnimations({ subtree: true })[0]?.currentTime;
  navigate(url.pathname + url.search, {
    card: link.matches('.product-card') ? link : null,
    highlightFilter,
    revealClear: Boolean(highlightFilter && !document.querySelector('a.clear-filters'))
  });
  if (link.closest('.pagination')) app.querySelector('.results-summary').focus({ preventScroll: true });
  if (filter) {
    const summary = document.getElementById(highlightFilter).querySelector('summary');
    summary.focus({ preventScroll: true });
    if (typeof motionTime === 'number') {
      const icon = summary.querySelector('.catalog-icon');
      for (const motion of icon.getAnimations({ subtree: true })) {
        // The reset option plays once, so carry across the current cycle only.
        motion.currentTime = motionTime % motion.effect.getTiming().duration;
      }
    }
  }
});
document.addEventListener('toggle', e => {
  if (e.target.id === 'brand-filter' && !e.target.open) {
    const input = e.target.querySelector('.brand-search');
    input.value = '';
    searchBrandOptions(input);
  }
  if (e.target.id === 'size-filter' && !e.target.open) showSizeStep(e.target);
  if (!e.target.matches?.('.filter-menu[open]')) return;
  for (const menu of document.querySelectorAll('.filter-menu[open]')) {
    if (menu !== e.target) menu.open = false;
  }
}, true);
document.addEventListener('error', e => {
  if (e.target instanceof HTMLImageElement && e.target.matches('.title-mark')) {
    e.target.remove();
  } else if (e.target instanceof HTMLImageElement && e.target.closest('.product-art, .detail-art')) {
    e.target.outerHTML = placeholder();
  }
}, true);
document.addEventListener('load', e => settleDetailImage(e.target), true);
document.addEventListener('keydown', e => {
  const size = e.target.closest?.('[data-size-number]');
  if (size && e.key === 'ArrowRight') {
    showSizeStep(size.closest('.filter-menu'), size.dataset.sizeNumber, true);
    e.preventDefault();
    return;
  }
  if (e.key === 'Escape') hidePhotoTooltip();
  const menu = e.target?.closest?.('.filter-menu[open]');
  if (menu && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
    if (e.target.matches('.brand-search') && ['Home', 'End', 'ArrowUp'].includes(e.key)) return;
    const options = [...menu.querySelectorAll('.filter-options a:not([hidden]), .brand-choice:not([hidden]) input')];
    const index = options.indexOf(document.activeElement);
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? options.length - 1 : (index + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
    options[next]?.focus();
    e.preventDefault();
  }
  if (e.key === 'Escape' && menu) {
    menu.open = false;
    menu.querySelector('summary').focus();
    e.preventDefault();
  }
});
window.addEventListener('popstate', () => render({ animateCatalog: !location.pathname.startsWith('/shoe/') }));
function refreshPicksTimer() {
  const home = app.querySelector?.('.home-picks');
  if (home && Number(home.dataset.edition) !== picksDay()) { render(); return; }
  const timer = app.querySelector?.('.picks-timer');
  if (!timer) return;
  const now = Date.now();
  if (Number(timer.dataset.picksDay) !== picksDay(now)) { render(); return; }
  const countdown = nextPicksCountdown(now);
  timer.querySelectorAll('.picks-time-tile').forEach((tile, index) => flipTimeTile(tile, countdown.split(':')[index]));
  const text = timer.querySelector('.picks-timer-text');
  if (text) text.textContent = `${countdown} until the next picks selection at midnight UTC`;
}
function flipTimeTile(tile, value) {
  const current = tile.querySelector('.picks-time-current');
  const next = tile.querySelector('.picks-time-next');
  if (!current || !next || current.textContent === value) return;
  clearTimeout(tile.flipTimeout);
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    current.textContent = value;
    next.textContent = value;
    tile.classList.remove('is-flipping');
    return;
  }
  tile.classList.remove('is-flipping');
  next.textContent = value;
  void tile.offsetWidth;
  tile.classList.add('is-flipping');
  tile.flipTimeout = setTimeout(() => {
    current.textContent = value;
    tile.classList.remove('is-flipping');
  }, 390);
}
window.setInterval?.(refreshPicksTimer, 1000);
document.addEventListener('visibilitychange', refreshPicksTimer);
render();
