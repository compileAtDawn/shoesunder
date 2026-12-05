export const budgets = [10, 25, 50, 100, 150];
export const categories = ['Sneakers', 'Running', 'Everyday', 'Slides', 'Outdoor'];
export const products = [
  {slug:'canvas-low',name:'Canvas Low',category:'Sneakers',price:9,was:14,color:'Cream',image:'shoe-01.svg',tag:'Under $10',deal:true},
  {slug:'weekend-slide',name:'Weekend Slide',category:'Slides',price:8,was:12,color:'Peach',image:'shoe-02.svg',tag:'Easy days',deal:true},
  {slug:'park-lace',name:'Park Lace',category:'Everyday',price:18,was:24,color:'Sage',image:'shoe-03.svg',tag:'Everyday pick'},
  {slug:'court-classic',name:'Court Classic',category:'Sneakers',price:24,was:32,color:'Butter',image:'shoe-04.svg',tag:'Fan favorite',deal:true},
  {slug:'daybreak-knit',name:'Daybreak Knit',category:'Running',price:22,was:29,color:'Sky',image:'shoe-05.svg',tag:'Light feel'},
  {slug:'soft-step',name:'Soft Step',category:'Everyday',price:27,was:36,color:'Lilac',image:'shoe-06.svg',tag:'Soft landing',deal:true},
  {slug:'trail-scout',name:'Trail Scout',category:'Outdoor',price:38,was:48,color:'Moss',image:'shoe-07.svg',tag:'Explore more'},
  {slug:'city-runner',name:'City Runner',category:'Running',price:42,was:55,color:'Coral',image:'shoe-08.svg',tag:'Ready to move',deal:true},
  {slug:'breeze-slip',name:'Breeze Slip',category:'Everyday',price:33,was:44,color:'Sand',image:'shoe-09.svg',tag:'Slip on'},
  {slug:'retro-court',name:'Retro Court',category:'Sneakers',price:46,was:59,color:'Mint',image:'shoe-10.svg',tag:'Retro mood'},
  {slug:'ridge-walker',name:'Ridge Walker',category:'Outdoor',price:58,was:72,color:'Rust',image:'shoe-11.svg',tag:'Weekend trail'},
  {slug:'tempo-flex',name:'Tempo Flex',category:'Running',price:64,was:79,color:'Cobalt',image:'shoe-12.svg',tag:'Move freely'},
  {slug:'cloud-slide',name:'Cloud Slide',category:'Slides',price:54,was:68,color:'Lavender',image:'shoe-13.svg',tag:'Cloud comfort'},
  {slug:'studio-knit',name:'Studio Knit',category:'Everyday',price:78,was:96,color:'Rose',image:'shoe-14.svg',tag:'A little lighter',deal:true},
  {slug:'summit-hiker',name:'Summit Hiker',category:'Outdoor',price:92,was:118,color:'Olive',image:'shoe-15.svg',tag:'Take the long way',deal:true},
  {slug:'motion-pro',name:'Motion Pro',category:'Running',price:108,was:139,color:'Ink',image:'shoe-16.svg',tag:'Go further'},
  {slug:'arc-court',name:'Arc Court',category:'Sneakers',price:116,was:148,color:'Terracotta',image:'shoe-17.svg',tag:'Fresh take'},
  {slug:'wander-high',name:'Wander High',category:'Outdoor',price:142,was:179,color:'Stone',image:'shoe-18.svg',tag:'Made to roam'}
];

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
    (!state.budget || p.price < state.budget) &&
    (!state.category || p.category === state.category) &&
    (!state.deals || p.deal) &&
    (!q || `${p.name} ${p.category} ${p.color} ${p.tag}`.toLowerCase().includes(q))
  );
  if (state.sort === 'price-asc') result = result.sort((a,b) => a.price - b.price);
  if (state.sort === 'price-desc') result = result.sort((a,b) => b.price - a.price);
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
