import { products as sourceProducts } from './catalog-source.js';
import { productImages } from './catalog-images.js';
import { productMetadata } from './catalog-metadata.js';
import { materialTypes, materialsInText } from './materials.js';
import { displayBrandName, productName } from './product-name.js';

export const budgets = [10, 25, 50, 100, 150];
export const categories = ['Sneakers', 'Running', 'Everyday', 'Slides', 'Outdoor', 'Boots', 'Crocs'];
const slidesAndCrocs = 'Slides & Crocs';
export const browseCategory = category => category === 'Slides' || category === 'Crocs' ? slidesAndCrocs : category;
export const browseCategories = [...new Set(categories.map(browseCategory))];
const categorySlug = category => category === slidesAndCrocs ? 'slides-and-crocs' : category.toLowerCase();
const categoriesBySlug = new Map([...categories, slidesAndCrocs].map(category => [categorySlug(category), category]));
export const audiences = ['Men', 'Women', 'Kids', 'Unisex'];
const colorNames = ['Black', 'White', 'Gray', 'Blue', 'Brown', 'Beige', 'Red', 'Pink', 'Green', 'Purple', 'Yellow', 'Orange'];
const colorPattern = /\b(black|white|gr[ae]y|silver|charcoal|graphite|blue|navy|brown|tan|cognac|chocolate|beige|cream|ivory|khaki|sand|red|burgundy|maroon|pink|green|olive|purple|lavender|yellow|gold|orange)\b/i;
const colorAliases = { grey:'Gray', gray:'Gray', silver:'Gray', charcoal:'Gray', graphite:'Gray', navy:'Blue', tan:'Brown', cognac:'Brown', chocolate:'Brown', cream:'Beige', ivory:'Beige', khaki:'Beige', sand:'Beige', burgundy:'Red', maroon:'Red', olive:'Green', lavender:'Purple', gold:'Yellow' };
const colorFamily = value => {
  if (!value) return null;
  const match = colorPattern.exec(value);
  return match ? colorAliases[match[1].toLowerCase()] ?? match[1][0].toUpperCase() + match[1].slice(1).toLowerCase() : 'Other';
};
const numericSize = value => /^(\d{1,2}(?:\.\d)?)(?:\s|$)/.exec(value)?.[1] ?? null;
const sizeWidths = ['Narrow', 'Wide', 'X-Wide', 'XX-Wide'];
const widthSize = value => /^(\d{1,2}(?:\.\d)?) (Narrow|Wide|X-Wide|XX-Wide)$/.exec(value);
const exactSize = value => widthSize(value) ? value : numericSize(value) && `${numericSize(value)} Standard`;

export function audienceFromTitle(title) {
  const text = title.toLowerCase();
  if (/\b(kids?|boys?|girls?|toddlers?|youth|child(?:ren)?|infants?|baby)\b/.test(text)) return 'Kids';
  if (/\bunisex\b/.test(text)) return 'Unisex';
  const men = /\b(men|mens|men's|man|male)\b/.test(text);
  const women = /\b(women|womens|women's|ladies|lady|female)\b/.test(text);
  return men && women ? 'Unisex' : men ? 'Men' : women ? 'Women' : 'Unisex';
}

const normalizedAudience = source => source.audience === 'Not specified'
  ? 'Unisex'
  : source.audience ?? audienceFromTitle(source.title);

const validCoupon = percent => Number.isFinite(percent) && percent > 0 && percent <= 100;

export function hasDealSavings(source) {
  if (!(Number.isFinite(source.price) && source.price > 0)) return false;
  return (source.dealType === 'reference-price' && Number.isFinite(source.referencePrice) && source.referencePrice > source.price) ||
    (source.dealType === 'coupon' && validCoupon(source.couponPercent));
}

export const products = sourceProducts.map(source => ({
  asin: source.asin,
  slug: source.asin.toLowerCase(),
  brand: displayBrandName(source.brand, source.title),
  title: source.title,
  name: productName(source),
  category: source.category,
  style: source.style ?? null,
  offerVariant: source.offerVariant ?? null,
  price: Number.isFinite(source.price) ? source.price : null,
  productUrl: source.productUrl,
  sourceUrl: source.sourceUrl,
  observedDate: source.observedDate,
  audience: normalizedAudience(source),
  dealType: source.dealType ?? null,
  referencePrice: source.referencePrice ?? null,
  referencePriceType: source.referencePriceType === 'typical' ? 'typical' : 'list',
  couponPercent: validCoupon(source.couponPercent) ? source.couponPercent : null,
  discountPercent: source.referencePrice > source.price ? Math.round((1 - source.price / source.referencePrice) * 100) : null,
  image: productImages[source.asin] ?? null,
  sizes: source.offerVariant ? [source.offerVariant.size] : productMetadata[source.asin]?.sizes ?? [],
  color: source.offerVariant?.color ?? productMetadata[source.asin]?.color ?? null,
  colorGroup: colorFamily(source.offerVariant?.color ?? productMetadata[source.asin]?.color),
  materials: source.materials ?? productMetadata[source.asin]?.materials ?? materialsInText(source.title),
  metadataDate: source.offerVariant ? source.observedDate : productMetadata[source.asin]?.observedDate ?? null,
  tag: displayBrandName(source.brand, source.title),
  deal: hasDealSavings(source)
}));
const displayed = products.filter(product => product.deal && product.image);
const brandByKey = new Map(displayed.map(p => [p.brand.trim().toLowerCase(), p.brand.trim()]));
export const brands = [...brandByKey.values()].sort((a, b) => a.localeCompare(b, 'en'));
const brandFilterNames = new Map(brandByKey);
for (const source of sourceProducts) {
  const raw = source.brand.trim().toLowerCase();
  const canonical = brandByKey.get(displayBrandName(source.brand, source.title).trim().toLowerCase());
  if (canonical && !brandByKey.has(raw)) brandFilterNames.set(raw, canonical);
}
const offerSizes = product => product.offerVariant ? [product.offerVariant.size] : [];
export const shoeSizes = [...new Set(displayed.flatMap(product => offerSizes(product).map(numericSize).filter(Boolean)))].sort((a, b) => Number(a) - Number(b));
export const colors = [...colorNames, 'Other'].filter(color => displayed.some(product => product.colorGroup === color));
export const materials = materialTypes.filter(material => displayed.some(product => product.materials.includes(material)));
export function readState(location) {
  const path = location.pathname.replace(/\/$/, '') || '/';
  const params = new URLSearchParams(location.search);
  const routeBudget = Number(path.slice(1));
  // Keep filters from links shared by the previous homepage.
  const queryBudget = Number(params.get('budget') ?? (path === '/' ? params.get('pickUnder') : null));
  const budget = budgets.includes(routeBudget) ? routeBudget : budgets.includes(queryBudget) ? queryBudget : null;
  const audience = (params.get('audience') ?? (path === '/' ? params.get('pickFor') : null))?.toLowerCase();
  const routeCategory = path.startsWith('/category/') ? decodeURIComponent(path.split('/')[2] || '') : null;
  const requestedCategory = routeCategory || params.get('category');
  const coupons = params.get('coupons');
  const state = {
    path,
    budget,
    brands: [...new Set(params.getAll('brand').map(value => brandFilterNames.get(displayBrandName(value).trim().toLowerCase())).filter(Boolean))],
    category: categoriesBySlug.get(requestedCategory?.toLowerCase()) || null,
    audience: audience === 'not specified'
      ? 'Unisex'
      : audiences.find(a => a.toLowerCase() === audience) || null,
    size: params.get('size') || null,
    color: colors.find(color => color.toLowerCase() === params.get('color')?.toLowerCase()) || null,
    material: materials.find(material => material.toLowerCase() === params.get('material')?.toLowerCase()) || null,
    lightning: params.get('lightning') === '1',
    offerType: coupons === 'only' ? 'coupon' : coupons === '0' ? 'reference' : 'all',
    query: (params.get('q') || '').trim(),
    deals: path === '/deals' || params.get('deals') === '1',
    sort: ['featured','price-asc','price-desc','discount-asc','discount-desc'].includes(params.get('sort')) ? params.get('sort') : 'featured'
  };
  // A brand change can yield zero deals while the shopper's other filters still apply.
  if (state.size && !(numericSize(state.size) === state.size || exactSize(state.size) === state.size)) state.size = null;
  if (state.material && !availableMaterials({ ...state, brands: [], query: '' }).includes(state.material)) state.material = null;
  return state;
}

export function filterProducts(state) {
  const q = displayBrandName(state.query || '').toLowerCase();
  const selected = new Set(selectedBrands(state).map(brand => brand.toLowerCase()));
  let result = products.filter(p =>
    (!state.budget || (p.price !== null && p.price < state.budget)) &&
    (!state.category || p.category === state.category || browseCategory(p.category) === state.category) &&
    (!selected.size || selected.has(p.brand.trim().toLowerCase())) &&
    p.deal && Boolean(p.image) &&
    (state.offerType !== 'coupon' || p.couponPercent !== null) &&
    (state.offerType !== 'reference' || p.discountPercent !== null) &&
    (!state.lightning || p.discountPercent > 40) &&
    (!state.audience || p.audience === state.audience) &&
    (!state.size || offerSizes(p).some(size => exactSize(size) === state.size || numericSize(size) === state.size)) &&
    (!state.color || p.colorGroup === state.color) &&
    (!state.material || p.materials.includes(state.material)) &&
    (!q || `${p.name} ${p.category} ${p.asin}`.toLowerCase().includes(q) ||
      `${p.brand} ${p.title} ${p.category} ${p.asin}`.toLowerCase().includes(q) ||
      [p.style, ...p.materials].some(value => value && `${value} ${p.category}`.toLowerCase().includes(q)))
  );
  if (state.sort === 'price-asc') result = result.sort((a,b) =>
    a.price === null ? (b.price === null ? 0 : 1) : b.price === null ? -1 : a.price - b.price);
  if (state.sort === 'price-desc') result = result.sort((a,b) =>
    a.price === null ? (b.price === null ? 0 : 1) : b.price === null ? -1 : b.price - a.price);
  if (state.sort === 'discount-desc') result = result.sort((a,b) =>
    a.discountPercent === null ? (b.discountPercent === null ? 0 : 1) : b.discountPercent === null ? -1 : b.discountPercent - a.discountPercent);
  if (state.sort === 'discount-asc') result = result.sort((a,b) =>
    a.discountPercent === null ? (b.discountPercent === null ? 0 : 1) : b.discountPercent === null ? -1 : a.discountPercent - b.discountPercent);
  return result;
}

export function availableSizes(state) {
  return [...new Set(filterProducts({ ...state, size: null })
    .flatMap(product => offerSizes(product).map(numericSize).filter(Boolean)))]
    .sort((a, b) => Number(a) - Number(b));
}

export function distinctOffers(matches) {
  // Amazon surfaced the same offer as a search card and a verified variant.
  const verifiedRealtree = matches.find(product => product.asin === 'B0DBMX237Y');
  if (!verifiedRealtree) return matches;
  return matches.filter(product => product.asin !== 'B0DG6NW3KT'
    || product.price !== verifiedRealtree.price
    || product.referencePrice !== verifiedRealtree.referencePrice
    || product.dealType !== verifiedRealtree.dealType
    || product.couponPercent !== verifiedRealtree.couponPercent
    || product.referencePriceType !== verifiedRealtree.referencePriceType);
}

export function paginateProducts(matches, requestedPage) {
  const pageSize = 50;
  const total = matches.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = /^\d+$/.test(requestedPage) ? Math.min(pageCount, Math.max(1, Number(requestedPage))) : 1;
  const offset = (page - 1) * pageSize;
  const items = matches.slice(offset, offset + pageSize);
  return { page, pageCount, items, total, first: total ? offset + 1 : 0, last: offset + items.length };
}

export function sizeOptions(state) {
  const sizes = filterProducts({ ...state, size: null }).flatMap(offerSizes);
  const sortSizes = values => [...new Set(values)].sort((a, b) => Number(a) - Number(b));
  const options = sortSizes(sizes.map(numericSize).filter(Boolean))
    .map(size => ({ value: size, label: size }));
  const variants = new Set(sizes.map(exactSize).filter(Boolean));
  for (const width of ['Standard', ...sizeWidths]) {
    const label = { 'X-Wide': 'Extra wide', 'XX-Wide': 'Double extra wide' }[width] ?? width;
    const fitShort = { Standard: 'S', Narrow: 'N', Wide: 'W', 'X-Wide': 'XW', 'XX-Wide': 'XXW' }[width];
    const numbers = options.filter(option => variants.has(`${option.value} ${width}`)).map(option => option.value);
    options.push(...numbers.map(size => ({
      value: `${size} ${width}`, label: `${size} ${label.toLowerCase()}`, fitSize: size, fitShort
    })));
  }
  return options;
}

export function availableMaterials(state) {
  const matching = filterProducts({ ...state, material: null });
  return materialTypes.filter(material => matching.some(product => product.materials.includes(material)));
}

function selectedBrands(state) {
  return state.brands ?? (state.brand ? [state.brand] : []);
}

export function stateUrl(state) {
  let path = '/';
  if (state.budget) path = `/${state.budget}`;
  else if (state.category) path = `/category/${categorySlug(state.category)}`;
  else if (state.deals) path = '/deals';
  const params = new URLSearchParams();
  if (state.budget && state.category) params.set('category', categorySlug(state.category));
  for (const brand of selectedBrands(state)) params.append('brand', brand.toLowerCase());
  if (state.audience) params.set('audience', state.audience.toLowerCase());
  if (state.size) params.set('size', state.size);
  if (state.color) params.set('color', state.color.toLowerCase());
  if (state.material) params.set('material', state.material.toLowerCase());
  if (state.offerType === 'coupon') params.set('coupons', 'only');
  if (state.offerType === 'reference') params.set('coupons', '0');
  if (state.lightning) params.set('lightning', '1');
  if (state.deals && path !== '/deals') params.set('deals', '1');
  if (state.query) params.set('q', state.query);
  if (state.sort && state.sort !== 'featured') params.set('sort', state.sort);
  return params.size ? `${path}?${params}` : path;
}
