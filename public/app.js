import { budgets, categories, products, readState, filterProducts, stateUrl } from './catalog.js';

const app = document.querySelector('#app');
const money = n => `$${n}`;
const image = p => `/assets/${p.image}`;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

function productCard(p, returnUrl) {
  const href = `/shoe/${p.slug}?from=${encodeURIComponent(returnUrl)}`;
  return `<a class="product-card" href="${href}" data-link aria-label="View ${escapeHtml(p.name)}, demo price ${money(p.price)}">
    <div class="product-art art-${p.slug}"><span class="product-badge">${escapeHtml(p.tag)}</span><img src="${image(p)}" alt="Illustration of ${escapeHtml(p.name)} in ${escapeHtml(p.color)}" loading="lazy"></div>
    <div class="product-info"><div><span class="eyebrow">${escapeHtml(p.category)} · ${escapeHtml(p.color)}</span><h3>${escapeHtml(p.name)}</h3></div><div class="price"><strong>${money(p.price)}</strong>${p.deal?`<s>${money(p.was)}</s>`:''}</div></div>
    <span class="demo-label">Illustrative demo price</span>
  </a>`;
}

function hero() {
  return `<section class="hero wrap"><div class="hero-copy"><span class="pill light-pill">HELLO, HAPPY FEET ✳</span><h1>Good shoes.<br><em>Good prices.</em></h1><p>Find your next favorite pair at a price that feels just right. Pick a budget, follow your mood, and explore.</p><a href="#shop" class="button primary-button">Explore shoes <span aria-hidden="true">↗</span></a><div class="hero-note"><span class="dot"></span> A playful demo storefront · prices are illustrative</div></div><div class="hero-visual"><div class="hero-orbit orbit-one"></div><div class="hero-orbit orbit-two"></div><span class="hero-sticker">find your<br><b>solemate</b> ✦</span><img src="/assets/shoe-10.svg" alt="Illustration of a mint green sneaker"><span class="hero-spark spark-one">✳</span><span class="hero-spark spark-two">✳</span></div></section>`;
}

function budgetStrip(state) {
  return `<section class="budget-section wrap" aria-label="Shop by budget"><div class="section-intro"><div><span class="eyebrow accent">THE SWEET SPOT</span><h2>Shop by budget<span class="heading-dot">.</span></h2></div><p>Great finds for every number.</p></div><div class="budget-grid">${budgets.map((n,i) => `<a class="budget-card budget-${i}${state.budget===n?' active':''}" href="/${n}" data-link><span>UNDER</span><strong>$${n}</strong><span class="budget-arrow" aria-hidden="true">↗</span></a>`).join('')}</div></section>`;
}

function categoryStrip(state) {
  const icons = ['✳','↗','☼','〰','⌁'];
  return `<section class="categories wrap" aria-label="Shop by category"><div class="section-intro"><div><span class="eyebrow accent">YOUR KIND OF COMFORT</span><h2>Find your lane<span class="heading-dot">.</span></h2></div><p>Whatever the day has planned.</p></div><div class="category-grid">${categories.map((c,i)=>`<a href="/category/${c.toLowerCase()}" data-link class="category-card category-${i}${state.category===c?' active':''}"><span class="category-icon" aria-hidden="true">${icons[i]}</span><strong>${c}</strong><span class="category-arrow" aria-hidden="true">↗</span></a>`).join('')}</div></section>`;
}

function catalog(state, home) {
  const filtered = filterProducts(state);
  const title = state.query ? `Results for “${escapeHtml(state.query)}”` : state.budget ? `Great finds under $${state.budget}` : state.category ? `${state.category} to love` : state.deals ? 'The good deals' : 'Fresh finds for your feet';
  return `<section class="shop-section wrap" id="shop"><div class="section-intro shop-intro"><div><span class="eyebrow accent">THE SHOE EDIT</span><h2>${title}<span class="heading-dot">.</span></h2><p>${home ? 'A few favorites to get you started.' : `${filtered.length} illustrative ${filtered.length===1?'shoe':'shoes'} found.`}</p></div><a href="/deals" data-link class="text-link">See all deals <span aria-hidden="true">↗</span></a></div>
  <div class="toolbar"><form id="search-form" role="search"><label for="search-input" class="sr-only">Search shoes</label><span class="search-icon" aria-hidden="true">⌕</span><input id="search-input" type="search" name="q" placeholder="Search styles, colors, categories..." value="${escapeHtml(state.query)}"><button type="submit">Search</button></form><div class="filter-controls"><label class="select-wrap"><span>Budget</span><select id="budget-filter" aria-label="Filter by budget"><option value="">Any budget</option>${budgets.map(n=>`<option value="${n}"${state.budget===n?' selected':''}>Under $${n}</option>`).join('')}</select></label><label class="select-wrap"><span>Category</span><select id="category-filter" aria-label="Filter by category"><option value="">All categories</option>${categories.map(c=>`<option value="${c}"${state.category===c?' selected':''}>${c}</option>`).join('')}</select></label><label class="select-wrap"><span>Sort</span><select id="sort-filter" aria-label="Sort shoes"><option value="featured"${state.sort==='featured'?' selected':''}>Featured</option><option value="price-asc"${state.sort==='price-asc'?' selected':''}>Price: low to high</option><option value="price-desc"${state.sort==='price-desc'?' selected':''}>Price: high to low</option></select></label><label class="deals-toggle"><input id="deals-filter" type="checkbox"${state.deals?' checked':''}><span>Deals only</span></label></div></div>
  ${filtered.length ? `<div class="product-grid">${filtered.map(p=>productCard(p,stateUrl(state))).join('')}</div>` : `<div class="empty-state"><span aria-hidden="true">✳</span><h3>No shoes found yet.</h3><p>Try another search, budget, or category to find your fit.</p><a href="/" data-link class="button primary-button">Clear filters ↗</a></div>`}
  </section>`;
}

function promo() {
  return `<section class="promo wrap"><div><span class="eyebrow">A LITTLE SOMETHING EXTRA</span><h2>More fun. Less spend.</h2><p>See every illustrated deal in this demo collection.</p><a class="button dark-button" href="/deals" data-link>Explore deals ↗</a></div><div class="promo-art"><img src="/assets/shoe-08.svg" alt="Illustration of a coral running shoe" loading="lazy"><span>good<br>finds!</span></div></section>`;
}

function productDetail(slug) {
  const p = products.find(item=>item.slug===slug);
  if (!p) return `<section class="wrap missing"><h1>We couldn't find that shoe.</h1><p>Explore the collection for another favorite.</p><a class="button primary-button" href="/" data-link>Shop all shoes ↗</a></section>`;
  const from = new URLSearchParams(location.search).get('from');
  const back = from?.startsWith('/') && !from.startsWith('//') ? from : '/';
  document.title = `${p.name} | ShoesUnder demo`;
  return `<section class="wrap detail"><div class="breadcrumbs"><a href="${escapeHtml(back)}" data-link>Shop</a><span> / </span><a href="/category/${p.category.toLowerCase()}" data-link>${p.category}</a><span> / </span>${escapeHtml(p.name)}</div><div class="detail-layout"><div class="detail-art"><span class="detail-art-label">${escapeHtml(p.tag)}</span><img src="${image(p)}" alt="Illustration of ${escapeHtml(p.name)} in ${escapeHtml(p.color)}"></div><div class="detail-copy"><span class="eyebrow accent">${escapeHtml(p.category.toUpperCase())} · ${escapeHtml(p.color.toUpperCase())}</span><h1>${escapeHtml(p.name)}<span class="heading-dot">.</span></h1><p class="detail-tagline">Your kind of everyday adventure starts here.</p><div class="detail-price"><strong>${money(p.price)}</strong>${p.deal?`<s>${money(p.was)}</s>`:''}<span>Illustrative demo price</span></div><div class="detail-rule"></div><h2>A closer look</h2><p>Meet a playful concept pair made for the ShoesUnder demo. The illustration, style and price shown here are examples for browsing only.</p><div class="detail-facts"><div><span>Style</span><strong>${escapeHtml(p.category)}</strong></div><div><span>Color</span><strong>${escapeHtml(p.color)}</strong></div>${p.deal?`<div><span>Demo saving</span><strong>${money(p.was-p.price)}</strong></div>`:''}</div><div class="demo-callout"><b>Just browsing?</b><br>This is a concept catalog. There is no inventory, live offer or checkout.</div><a class="button primary-button" href="${escapeHtml(back)}" data-link>← Back to shoes</a></div></div></section><section class="wrap related"><div class="section-intro"><div><span class="eyebrow accent">KEEP EXPLORING</span><h2>More to love<span class="heading-dot">.</span></h2></div></div><div class="product-grid">${products.filter(item=>item.category===p.category&&item.slug!==p.slug).slice(0,4).map(item=>productCard(item,back)).join('')}</div></section>`;
}

function render() {
  const state = readState(location);
  if (state.path.startsWith('/shoe/')) app.innerHTML = productDetail(decodeURIComponent(state.path.split('/')[2] || ''));
  else {
    document.title = state.path==='/' && !location.search ? 'ShoesUnder — Good shoes. Good prices.' : 'Shop shoes | ShoesUnder demo';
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
