import { budgets, categories, products, readState, filterProducts, stateUrl } from './catalog.js';

const app = document.querySelector('#app');
const money = n => `$${n}`;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const priceText = p => p.price === null ? 'Price unavailable' : `${money(p.price)} · Observed on ${p.observedDate}`;
const priceMarkup = p => p.price === null ? '<strong>Price unavailable</strong>' : `<strong>${money(p.price)}</strong><span>Observed on ${escapeHtml(p.observedDate)}</span>`;
const placeholder = () => '<span role="img" aria-label="Product image unavailable">Product image unavailable</span>';

function productCard(p, returnUrl) {
  const href = `/shoe/${p.slug}?from=${encodeURIComponent(returnUrl)}`;
  return `<a class="product-card" href="${href}" data-link aria-label="View ${escapeHtml(p.name)}, ${escapeHtml(priceText(p))}">
    <div class="product-art">${placeholder()}</div>
    <div class="product-info"><div><span class="eyebrow">${escapeHtml(p.category)}</span><h3>${escapeHtml(p.name)}</h3></div><div class="price">${priceMarkup(p)}</div></div>
  </a>`;
}

function hero() {
  return `<section class="hero wrap"><div class="hero-copy"><span class="pill light-pill">HELLO, HAPPY FEET ✳</span><h1>Find your next<br><em>pair of shoes.</em></h1><p>Browse shoes by category or observed price. Product prices were recorded on their listed observation dates.</p><a href="#shop" class="button primary-button">Explore shoes <span aria-hidden="true">↗</span></a></div><div class="hero-visual"><div class="hero-orbit orbit-one"></div><div class="hero-orbit orbit-two"></div><span class="hero-sticker">find your<br><b>pair</b> ✦</span><span class="hero-spark spark-one">✳</span><span class="hero-spark spark-two">✳</span></div></section>`;
}

function budgetStrip(state) {
  return `<section class="budget-section wrap" aria-label="Shop by budget"><div class="section-intro"><div><span class="eyebrow accent">BROWSE BY PRICE</span><h2>Shop by budget<span class="heading-dot">.</span></h2></div><p>Based on observed prices.</p></div><div class="budget-grid">${budgets.map((n,i) => `<a class="budget-card budget-${i}${state.budget===n?' active':''}" href="/${n}" data-link><span>UNDER</span><strong>$${n}</strong><span class="budget-arrow" aria-hidden="true">↗</span></a>`).join('')}</div></section>`;
}

function categoryStrip(state) {
  const icons = ['✳','↗','☼','〰','⌁'];
  return `<section class="categories wrap" aria-label="Shop by category"><div class="section-intro"><div><span class="eyebrow accent">BROWSE CATEGORIES</span><h2>Find your lane<span class="heading-dot">.</span></h2></div></div><div class="category-grid">${categories.map((c,i)=>`<a href="/category/${c.toLowerCase()}" data-link class="category-card category-${i}${state.category===c?' active':''}"><span class="category-icon" aria-hidden="true">${icons[i]}</span><strong>${c}</strong><span class="category-arrow" aria-hidden="true">↗</span></a>`).join('')}</div></section>`;
}

function catalog(state, home) {
  const filtered = filterProducts(state);
  const title = state.deals ? 'Deals' : state.query ? `Results for “${escapeHtml(state.query)}”` : state.budget ? `Shoes observed under $${state.budget}` : state.category ? `${state.category} shoes` : 'Browse shoes';
  const summary = state.deals ? 'No verified deals are available.' : `${filtered.length} ${filtered.length===1?'shoe':'shoes'} found.`;
  return `<section class="shop-section wrap" id="shop"><div class="section-intro shop-intro"><div><span class="eyebrow accent">THE SHOE EDIT</span><h2>${title}<span class="heading-dot">.</span></h2><p>${summary}</p></div>${state.deals?'':'<a href="/deals" data-link class="text-link">View deals <span aria-hidden="true">↗</span></a>'}</div>
  <div class="toolbar"><form id="search-form" role="search"><label for="search-input" class="sr-only">Search shoes</label><span class="search-icon" aria-hidden="true">⌕</span><input id="search-input" type="search" name="q" placeholder="Search brands, styles, categories..." value="${escapeHtml(state.query)}"><button type="submit">Search</button></form><div class="filter-controls"><label class="select-wrap"><span>Budget</span><select id="budget-filter" aria-label="Filter by budget"><option value="">Any budget</option>${budgets.map(n=>`<option value="${n}"${state.budget===n?' selected':''}>Under $${n}</option>`).join('')}</select></label><label class="select-wrap"><span>Category</span><select id="category-filter" aria-label="Filter by category"><option value="">All categories</option>${categories.map(c=>`<option value="${c}"${state.category===c?' selected':''}>${c}</option>`).join('')}</select></label><label class="select-wrap"><span>Sort</span><select id="sort-filter" aria-label="Sort shoes"><option value="featured"${state.sort==='featured'?' selected':''}>Featured</option><option value="price-asc"${state.sort==='price-asc'?' selected':''}>Price: low to high</option><option value="price-desc"${state.sort==='price-desc'?' selected':''}>Price: high to low</option></select></label><label class="deals-toggle"><input id="deals-filter" type="checkbox"${state.deals?' checked':''}><span>Deals only</span></label></div></div>
  ${filtered.length ? `<div class="product-grid">${filtered.map(p=>productCard(p,stateUrl(state))).join('')}</div>` : `<div class="empty-state"><span aria-hidden="true">✳</span><h3>${state.deals?'No verified deals':'No shoes found'}</h3><p>${state.deals?'There are no verified deals in this catalog.':'Try another search, budget, or category.'}</p><a href="/" data-link class="button primary-button">Browse all shoes ↗</a></div>`}
  </section>`;
}

function promo() {
  return `<section class="promo wrap"><div><span class="eyebrow">EXPLORE THE CATALOG</span><h2>Find more shoes.</h2><p>Browse the full collection by category and observed price.</p><a class="button dark-button" href="/" data-link>Browse shoes ↗</a></div><div class="promo-art"><span>keep<br>looking ✳</span></div></section>`;
}

function productDetail(slug) {
  const p = products.find(item=>item.slug===slug);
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
  return `<section class="wrap detail"><div class="breadcrumbs"><a href="${escapeHtml(back)}" data-link>Shop</a><span> / </span><a href="/category/${p.category.toLowerCase()}" data-link>${escapeHtml(p.category)}</a><span> / </span>${escapeHtml(p.name)}</div><div class="detail-layout"><div class="detail-art">${placeholder()}</div><div class="detail-copy"><span class="eyebrow accent">${escapeHtml(p.category.toUpperCase())}</span><h1>${escapeHtml(p.name)}<span class="heading-dot">.</span></h1><div class="detail-price">${priceMarkup(p)}</div><div class="detail-rule"></div><h2>Product information</h2><p>See the Amazon product page for product details and the latest price.</p><div class="detail-facts"><div><span>Brand</span><strong>${escapeHtml(p.brand)}</strong></div><div><span>Category</span><strong>${escapeHtml(p.category)}</strong></div><div><span>ASIN</span><strong>${escapeHtml(p.asin)}</strong></div></div><a class="button primary-button" href="${escapeHtml(p.productUrl)}" target="_blank" rel="noopener noreferrer">View on Amazon ↗</a> <a class="button dark-button" href="${escapeHtml(back)}" data-link>← Back to shoes</a></div></div></section><section class="wrap related"><div class="section-intro"><div><span class="eyebrow accent">KEEP EXPLORING</span><h2>More shoes<span class="heading-dot">.</span></h2></div></div><div class="product-grid">${products.filter(item=>item.category===p.category&&item.slug!==p.slug).slice(0,4).map(item=>productCard(item,back)).join('')}</div></section>`;
}

function render() {
  const state = readState(location);
  if (state.path.startsWith('/shoe/')) app.innerHTML = productDetail(decodeURIComponent(state.path.split('/')[2] || ''));
  else {
    document.title = state.path==='/' && !location.search ? 'ShoesUnder — Browse shoes' : 'Shop shoes | ShoesUnder';
    const home = state.path==='/' && !location.search;
    app.innerHTML = `${home?hero():''}${budgetStrip(state)}${categoryStrip(state)}${catalog(state,home)}${home?promo():''}`;
    wireFilters(state);
  }
  document.querySelector('#mobile-nav').hidden = true;
  document.querySelector('#menu-button').setAttribute('aria-expanded','false');
}

function navigate(url) {
  history.pushState(null, '', url);
  render();
  scrollTo({top:0,behavior:'instant'});
}

function wireFilters(state) {
  const update = changes => navigate(stateUrl({...state,...changes}));
  document.querySelector('#search-form').addEventListener('submit', e => { e.preventDefault(); update({query:document.querySelector('#search-input').value.trim()}); });
  document.querySelector('#budget-filter').addEventListener('change', e => update({budget:Number(e.target.value)||null}));
  document.querySelector('#category-filter').addEventListener('change', e => update({category:e.target.value||null}));
  document.querySelector('#sort-filter').addEventListener('change', e => update({sort:e.target.value}));
  document.querySelector('#deals-filter').addEventListener('change', e => update({deals:e.target.checked}));
}

document.addEventListener('click', e => {
  const link = e.target.closest('a[data-link]');
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  const url = new URL(link.href);
  if (url.origin !== location.origin || url.hash) return;
  e.preventDefault();
  navigate(url.pathname + url.search);
});
document.querySelector('#menu-button').addEventListener('click', () => {
  const nav = document.querySelector('#mobile-nav');
  nav.hidden = !nav.hidden;
  document.querySelector('#menu-button').setAttribute('aria-expanded',String(!nav.hidden));
});
window.addEventListener('popstate',render);
render();
