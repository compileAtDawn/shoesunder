import { products as sourceProducts } from './catalog-source.js';
import { productImages } from './catalog-images.js';

export const budgets = [10, 25, 50, 100, 150];
export const categories = ['Sneakers', 'Running', 'Everyday', 'Slides', 'Outdoor', 'Boots', 'Crocs'];
export const audiences = ['Men', 'Women', 'Kids', 'Unisex', 'Not specified'];

export function audienceFromTitle(title) {
  const text = title.toLowerCase();
  if (/\bunisex\b/.test(text)) return 'Unisex';
  if (/\b(kids?|boys?|girls?|toddler|little kid|big kid|youth|infant|baby)\b/.test(text)) return 'Kids';
  const men = /\b(men|mens|men's|man|male)\b/.test(text);
  const women = /\b(women|womens|women's|ladies|lady|female)\b/.test(text);
  return men && women ? 'Unisex' : men ? 'Men' : women ? 'Women' : 'Not specified';
}

export const products = sourceProducts.map(source => ({
  asin: source.asin,
  slug: source.asin.toLowerCase(),
  brand: source.brand,
  title: source.title,
  name: source.brand === 'Unspecified' ? source.title : `${source.brand} ${source.title}`,
  category: source.category,
  price: Number.isFinite(source.price) ? source.price : null,
  productUrl: source.productUrl,
  sourceUrl: source.sourceUrl,
  observedDate: source.observedDate,
  audience: source.audience ?? audienceFromTitle(source.title),
  dealType: source.dealType ?? null,
  referencePrice: source.referencePrice ?? null,
  couponPercent: source.couponPercent ?? null,
  discountPercent: source.referencePrice > source.price ? Math.round((1 - source.price / source.referencePrice) * 100) : null,
  image: productImages[source.asin] ?? null,
  color: 'Unspecified',
  tag: source.brand,
  deal: Boolean(source.dealType)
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
    audience: audiences.find(a => a.toLowerCase() === params.get('audience')?.toLowerCase()) || null,
    lightning: params.get('lightning') === '1',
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
    p.deal && Boolean(p.image) &&
    (!state.lightning || p.discountPercent > 40) &&
    (!state.audience || p.audience === state.audience) &&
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
  if (state.audience) params.set('audience', state.audience.toLowerCase());
  if (state.lightning) params.set('lightning', '1');
  else if (state.path === '/') params.set('lightning', '0');
  if (state.deals && path !== '/deals') params.set('deals', '1');
  if (state.query) params.set('q', state.query);
  if (state.sort && state.sort !== 'featured') params.set('sort', state.sort);
  return path + (params.size ? `?${params}` : '');
}
