const drawer = document.querySelector('#mobile-navigation');
const trigger = document.querySelector('.nav-trigger');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let sliding;

// A single click in reading text can leave a document caret. Keep real text selections.
document.addEventListener('click', () => {
  if (document.activeElement?.matches(':read-write')) return;
  const selection = window.getSelection();
  if (selection?.rangeCount && selection.isCollapsed) selection.removeAllRanges();
});

document.addEventListener('focusout', event => {
  if (!event.target.matches?.(':read-write')) return;
  const selection = window.getSelection();
  if (selection?.isCollapsed) selection.removeAllRanges();
});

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

const header = document.querySelector('.site-header');
new ResizeObserver(() => {
  document.documentElement.style.setProperty('--site-header-height', header.offsetHeight + 'px');
}).observe(header);

const topLink = document.querySelector('.go-to-top');

function updateTopLink() {
  const nearTop = window.scrollY <= 160;
  if (topLink.inert !== nearTop) topLink.inert = nearTop;
}

updateTopLink();
window.addEventListener('pageshow', updateTopLink);
window.addEventListener('scroll', updateTopLink, { passive: true });
