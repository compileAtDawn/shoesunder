import { budgets, categories, audiences, products, readState, filterProducts, stateUrl } from './catalog.js';

const app = document.querySelector('#app');
const money = n => `$${n}`;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const priceText = p => p.price === null ? 'Price unavailable' : `${money(p.price)} · Observed on ${p.observedDate}`;
const priceMarkup = p => p.price === null ? '<strong>Price unavailable</strong>' : `<strong>${money(p.price)}</strong>${p.referencePrice ? `<s>${money(p.referencePrice)}</s>` : ''}<span>Observed on ${escapeHtml(p.observedDate)}</span>`;
const offerLabel = p => p.discountPercent !== null ? `${p.discountPercent}% off list price` : p.couponPercent ? `${p.couponPercent}% coupon` : 'Limited time deal';
const offerNote = p => p.discountPercent !== null ? `Compared with Amazon's listed $${p.referencePrice} reference price` : p.couponPercent ? 'Coupon may need to be applied on Amazon' : 'Limited time deal shown on Amazon';
const placeholder = () => '<span role="img" aria-label="Product image unavailable">Product image unavailable</span>';
const productImage = (p, priority = false) => p.image
  ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`
  : placeholder();

function productCard(p, returnUrl) {
  const href = `/shoe/${p.slug}?from=${encodeURIComponent(returnUrl)}`;
  return `<a class="product-card" href="${href}" data-link aria-label="View ${escapeHtml(p.name)}, ${escapeHtml(priceText(p))}">
    <div class="product-art">${productImage(p)}<span class="product-badge">${escapeHtml(offerLabel(p))}</span></div>
    <div class="product-info"><div><span class="eyebrow">${escapeHtml(p.category)} · ${escapeHtml(p.audience)}</span><h3>${escapeHtml(p.name)}</h3></div><div class="price">${priceMarkup(p)}</div></div>
  </a>`;
}

function hero() {
  return `<section class="hero wrap"><div class="hero-copy"><span class="pill light-pill">OBSERVED SHOE DEALS ✳</span><h1>Find your next<br><em>shoe deal.</em></h1><p>Browse observed shoe offers by price, category, and audience. Check the latest price and terms on Amazon.</p><a href="#shop" class="button primary-button">Explore deals <span aria-hidden="true">↗</span></a></div><div class="hero-visual"><div class="hero-orbit orbit-one"></div><div class="hero-orbit orbit-two"></div><span class="hero-sticker">find your<br><b>pair</b> ✦</span><span class="hero-spark spark-one">✳</span><span class="hero-spark spark-two">✳</span></div></section>`;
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

function filterMenu(id, label, options, selected, state, key) {
  const active = options.find(option => option.value === selected) ?? options[0];
  const compact = active.label;
  return `<details class="filter-menu" id="${id}"><summary><span class="filter-label">${label}</span><strong><span class="filter-full">${escapeHtml(active.label)}</span><span class="filter-compact">${escapeHtml(compact)}</span></strong><span class="filter-chevron" aria-hidden="true"></span></summary><div class="filter-options" aria-label="${label} options">${options.map(option => `<a href="${escapeHtml(stateUrl({...state, [key]: option.value}))}" data-link${option.value === selected ? ' aria-current="true"' : ''}>${escapeHtml(option.label)}<span aria-hidden="true">${option.value === selected ? '✓' : ''}</span></a>`).join('')}</div></details>`;
}

function catalog(state, home) {
  const filtered = filterProducts(state);
  const summary = `${filtered.length} ${filtered.length===1?'deal':'deals'} found`;
  return `<section class="shop-section wrap" id="shop">
  <div class="toolbar"><div class="filter-controls">${filterMenu('budget-filter', 'Budget', [{value:null,label:'Any budget'}, ...budgets.map(n => ({value:n,label:`Under $${n}`}))], state.budget, state, 'budget')}${filterMenu('category-filter', 'Category', [{value:null,label:'All categories'}, ...categories.map(c => ({value:c,label:c}))], state.category, state, 'category')}${filterMenu('audience-filter', 'For', [{value:null,label:'Everyone'}, ...audiences.map(a => ({value:a,label:a}))], state.audience, state, 'audience')}${filterMenu('sort-filter', 'Sort', [{value:'featured',label:'Featured'},{value:'price-asc',label:'Price: low to high'},{value:'price-desc',label:'Price: high to low'}], state.sort, state, 'sort')}<a class="lightning-filter${state.lightning?' active':''}" href="${escapeHtml(stateUrl({...state, lightning:!state.lightning}))}" data-link aria-pressed="${state.lightning}">⚡ Lightning deals <small>Over 40% off</small></a></div></div>
  <p class="results-summary">${summary}</p>
  ${filtered.length ? `<div class="product-grid">${filtered.map(p=>productCard(p,stateUrl(state))).join('')}</div>` : `<div class="empty-state"><span aria-hidden="true">✳</span><h3>No deals found</h3><p>Try another search, budget, category, or audience.</p><a href="/" data-link class="button primary-button">Browse all deals ↗</a></div>`}
  </section>`;
}

function promo() {
  return `<section class="promo wrap"><div><span class="eyebrow">EXPLORE THE CATALOG</span><h2>Find more shoes.</h2><p>Browse the full collection by category and observed price.</p><a class="button dark-button" href="/" data-link>Browse shoes ↗</a></div><div class="promo-art"><span>keep<br>looking ✳</span></div></section>`;
}

function productDetail(slug) {
  const p = products.find(item=>item.slug===slug && item.deal && item.image);
  if (!p) return `<section class="wrap missing"><h1>We couldn't find that shoe.</h1><p>Explore the collection for another favorite.</p><a class="button primary-button" href="/" data-link>Shop all shoes ↗</a></section>`;
  const from = new URLSearchParams(location.search).get('from');
  let back = '/';
  if (from) {
    try {
      const returnUrl = new URL(from, location.origin);
      if (returnUrl.origin === location.origin) {
        const href = returnUrl.pathname + returnUrl.search + returnUrl.hash;
        if (new URL(href, location.origin).origin === location.origin) back = href;
      }
    } catch {
      // An invalid return URL keeps the home fallback.
    }
  }
  document.title = `${p.name} | ShoesUnder`;
  return `<section class="wrap detail"><div class="breadcrumbs"><a href="${escapeHtml(back)}" data-link>Shop</a><span> / </span><a href="/category/${p.category.toLowerCase()}" data-link>${escapeHtml(p.category)}</a><span> / </span>${escapeHtml(p.name)}</div><div class="detail-layout"><div class="detail-art">${productImage(p, true)}<span class="detail-art-label">${escapeHtml(offerLabel(p))}</span></div><div class="detail-copy"><span class="eyebrow accent">${escapeHtml(p.category.toUpperCase())} · ${escapeHtml(p.audience.toUpperCase())}</span><h1>${escapeHtml(p.name)}<span class="heading-dot">.</span></h1><div class="detail-price">${priceMarkup(p)}</div><p class="offer-note">${escapeHtml(offerNote(p))}. Observed on ${escapeHtml(p.observedDate)}.</p><div class="detail-rule"></div><h2>Product information</h2><p>Check Amazon for the current price, coupon terms, and eligible sizes or colors.</p><div class="detail-facts"><div><span>Brand</span><strong>${escapeHtml(p.brand)}</strong></div><div><span>Audience</span><strong>${escapeHtml(p.audience)}</strong></div><div><span>ASIN</span><strong>${escapeHtml(p.asin)}</strong></div></div><a class="button primary-button" href="${escapeHtml(p.productUrl)}" target="_blank" rel="noopener noreferrer">View on Amazon ↗</a> <a class="button dark-button" href="${escapeHtml(back)}" data-link>← Back to deals</a></div></div></section><section class="wrap related"><div class="section-intro"><div><span class="eyebrow accent">KEEP EXPLORING</span><h2>More deals<span class="heading-dot">.</span></h2></div></div><div class="product-grid">${products.filter(item=>item.deal&&item.image&&item.category===p.category&&item.slug!==p.slug).slice(0,4).map(item=>productCard(item,back)).join('')}</div></section>`;
}

function render() {
  const state = readState(location);
  const headerControls = document.querySelector('#header-controls');
  headerControls?.replaceChildren?.();
  if (state.path.startsWith('/shoe/')) app.innerHTML = productDetail(decodeURIComponent(state.path.split('/')[2] || ''));
  else {
    document.title = state.path==='/' && !location.search ? 'ShoesUnder — Browse shoes' : 'Shop shoes | ShoesUnder';
    const home = state.path==='/' && !location.search;
    app.innerHTML = catalog(state, home);
    const toolbar = document.querySelector('.toolbar');
    if (toolbar) headerControls?.append?.(toolbar);
  }
}

function navigate(url) {
  history.pushState(null, '', url);
  render();
  scrollTo({top:0,behavior:'instant'});
}

document.addEventListener('click', e => {
  for (const menu of document.querySelectorAll?.('.filter-menu[open]') ?? []) {
    if (!menu.contains(e.target)) menu.open = false;
  }
  const link = e.target.closest('a[data-link]');
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  const url = new URL(link.href);
  if (url.origin !== location.origin || url.hash) return;
  e.preventDefault();
  navigate(url.pathname + url.search);
});
document.addEventListener('toggle', e => {
  if (!e.target.matches?.('.filter-menu[open]')) return;
  if (matchMedia('(max-width: 740px)').matches) {
    const box = e.target.querySelector('summary').getBoundingClientRect();
    e.target.style.setProperty('--menu-top', `${box.bottom + 6}px`);
    e.target.style.setProperty('--menu-left', `${Math.max(16, Math.min(box.left, innerWidth - 196))}px`);
  }
  for (const menu of document.querySelectorAll('.filter-menu[open]')) {
    if (menu !== e.target) menu.open = false;
  }
}, true);
document.addEventListener('error', e => {
  if (e.target instanceof HTMLImageElement && e.target.closest('.product-art, .detail-art')) {
    e.target.outerHTML = placeholder();
  }
}, true);
document.addEventListener('keydown', e => {
  const menu = e.target?.closest?.('.filter-menu[open]');
  if (menu && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
    const options = [...menu.querySelectorAll('.filter-options a')];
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
window.addEventListener('popstate',render);
render();
