import { products as sourceProducts } from './catalog-source.js';

export const budgets = [10, 25, 50, 100, 150];
export const categories = ['Sneakers', 'Running', 'Everyday', 'Slides', 'Outdoor'];

// The existing UI expects an image and color. These are generic placeholders,
// not product photos or observed color claims from the source snapshot.
const categoryImages = {
  Sneakers: 'shoe-01.svg',
  Running: 'shoe-05.svg',
  Everyday: 'shoe-03.svg',
  Slides: 'shoe-02.svg',
  Outdoor: 'shoe-07.svg'
};

export const products = sourceProducts.map(source => ({
  asin: source.asin,
  slug: source.asin.toLowerCase(),
  brand: source.brand,
  title: source.title,
  name: `${source.brand} ${source.title}`,
  category: source.category,
  price: Number.isFinite(source.price) ? source.price : null,
  productUrl: source.productUrl,
  sourceUrl: source.sourceUrl,
  observedDate: source.observedDate,
  image: categoryImages[source.category],
  color: 'Unspecified',
  tag: source.brand,
  deal: false
}));
export function readState(location) {
  const path = location.pathname.replace(/\/$/, '') || '/';
  const params = new URLSearchParams(location.search);
  const routeBudget = Number(path.slice(1));
  const budget = budgets.includes(routeBudget) ? routeBudget : budgets.includes(Number(params.get('budget'))) ? Number(params.get('budget')) : null;
  const routeCategory = path.startsWith('/category/') ? decodeURIComponent(path.split('/')[2] || '') : null;
  const requestedCategory = routeCategory || params.get('category');
  return {
    path,
    budget,
    category: categories.find(c => c.toLowerCase() === requestedCategory?.toLowerCase()) || null,
    query: (params.get('q') || '').trim(),
    deals: path === '/deals' || params.get('deals') === '1',
    sort: ['featured','price-asc','price-desc'].includes(params.get('sort')) ? params.get('sort') : 'featured'
  };
}

export function filterProducts(state) {
  const q = state.query.toLowerCase();
  let result = products.filter(p =>
    (!state.budget || (p.price !== null && p.price < state.budget)) &&
    (!state.category || p.category === state.category) &&
    (!state.deals || p.deal) &&
    (!q || `${p.name} ${p.category} ${p.asin}`.toLowerCase().includes(q))
  );
  if (state.sort === 'price-asc') result = result.sort((a,b) =>
    a.price === null ? (b.price === null ? 0 : 1) : b.price === null ? -1 : a.price - b.price);
  if (state.sort === 'price-desc') result = result.sort((a,b) =>
    a.price === null ? (b.price === null ? 0 : 1) : b.price === null ? -1 : b.price - a.price);
  return result;
}

export function stateUrl(state) {
  let path = '/';
  if (state.budget) path = `/${state.budget}`;
  else if (state.category) path = `/category/${state.category.toLowerCase()}`;
  else if (state.deals) path = '/deals';
  const params = new URLSearchParams();
  if (state.budget && state.category) params.set('category', state.category.toLowerCase());
  if (state.deals && path !== '/deals') params.set('deals', '1');
  if (state.query) params.set('q', state.query);
  if (state.sort && state.sort !== 'featured') params.set('sort', state.sort);
  return path + (params.size ? `?${params}` : '');
}
