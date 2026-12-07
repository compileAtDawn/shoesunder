const drawer = document.querySelector('#mobile-navigation');
const trigger = document.querySelector('.nav-trigger');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let sliding;

function slide(frames, closing = false) {
  sliding?.stop();
  if (reduced.matches || !window.Motion) {
    drawer.style.transform = '';
    return;
  }
  sliding = Motion.animate(drawer, { x: frames }, { duration: closing ? 0.15 : 0.24, ease: closing ? [0.4, 0, 0.8, 0.4] : [0.16, 1, 0.3, 1] });
  return sliding;
}

trigger.addEventListener('click', () => {
  drawer.showModal();
  trigger.setAttribute('aria-expanded', 'true');
  slide(['100%', '0%']);
});

drawer.addEventListener('close', () => {
  trigger.setAttribute('aria-expanded', String(drawer.open));
});

async function closeDrawer() {
  const movement = slide('100%', true);
  await movement;
  if (movement === sliding || !movement) drawer.close();
}

drawer.querySelector('.nav-close').addEventListener('click', closeDrawer);
drawer.addEventListener('cancel', event => {
  event.preventDefault();
  closeDrawer();
});
drawer.addEventListener('click', event => {
  if (event.target.closest('a')) drawer.close();
  else if (event.target === drawer && event.clientX < drawer.getBoundingClientRect().left) closeDrawer();
});
matchMedia('(max-width: 740px)').addEventListener('change', event => {
  if (!event.matches && drawer.open) drawer.close();
});

for (const type of ['pointerover', 'pointerout']) {
  document.addEventListener(type, event => {
    const card = event.target.closest('.product-card');
    if (!card || card.contains(event.relatedTarget) || event.pointerType !== 'mouse' || reduced.matches || !window.Motion) return;
    Motion.animate(card, { y: type === 'pointerover' ? -3 : 0 }, { type: 'spring', stiffness: 480, damping: 32 });
  });
}

const header = document.querySelector('.site-header');
let filters;
let controls;
const mobileLayout = matchMedia('(max-width: 740px)');
let scrollAnchor = window.scrollY;
let filterPointer = null;

function revealFilters() {
  controls?.classList.remove('filters-tucked');
  scrollAnchor = window.scrollY;
}

function updateFilterVisibility() {
  if (!mobileLayout.matches || !filters) return;
  const y = Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight));
  if (y <= filters.offsetHeight || controls.getBoundingClientRect().top > header.getBoundingClientRect().bottom + 1 || filterPointer !== null ||
      document.querySelector('.filter-menu[open], #icon-guide-panel:popover-open, #mobile-navigation[open]') ||
      filters.querySelector(':focus-visible')) {
    revealFilters();
    return;
  }
  const tucked = controls.classList.contains('filters-tucked');
  scrollAnchor = tucked ? Math.max(scrollAnchor, y) : Math.min(scrollAnchor, y);
  if ((!tucked && y - scrollAnchor >= 18) || (tucked && scrollAnchor - y >= 8)) {
    controls.classList.toggle('filters-tucked', !tucked);
    scrollAnchor = y;
  }
}

const headerObserver = new ResizeObserver(() => {
  document.documentElement.style.setProperty('--site-header-height', header.offsetHeight + 'px');
  if (filters) controls.style.setProperty('--filter-row-height', filters.offsetHeight + 'px');
});
headerObserver.observe(header);

function connectCatalogControls() {
  if (filters) headerObserver.unobserve(filters);
  controls = document.querySelector('#shop .catalog-controls');
  filters = controls?.querySelector('.results-line');
  filterPointer = null;
  revealFilters();
  if (!filters) return;
  headerObserver.observe(filters);
  filters.addEventListener('pointerdown', event => {
    filterPointer = event.pointerId;
    revealFilters();
  });
  filters.addEventListener('focusin', revealFilters);
}
document.addEventListener('catalog-rendered', connectCatalogControls);
connectCatalogControls();
function finishFilterPress(event) {
  if (filterPointer === event.pointerId) filterPointer = null;
}
window.addEventListener('pointerup', finishFilterPress);
window.addEventListener('pointercancel', finishFilterPress);
document.addEventListener('keydown', event => {
  if (event.key === 'Tab' && mobileLayout.matches) revealFilters();
});
document.addEventListener('toggle', event => {
  if (event.target.matches('.filter-menu[open], #icon-guide-panel:popover-open')) revealFilters();
}, true);
mobileLayout.addEventListener('change', revealFilters);
const topLink = document.querySelector('.go-to-top');

function updateTopLink() {
  const nearTop = window.scrollY <= 160;
  if (topLink.inert !== nearTop) topLink.inert = nearTop;
}

updateTopLink();
window.addEventListener('pageshow', updateTopLink);
window.addEventListener('scroll', () => {
  updateTopLink();
  updateFilterVisibility();
}, { passive: true });
