import { products } from './catalog.js';

const banner = document.getElementById('weekly-shortlist');
const form = banner.querySelector('form');
const invite = banner.querySelector('.shortlist-invite');
const reopen = document.querySelector('.shortlist-reopen');
function previewEnabled() {
  return new URLSearchParams(location.search).get('preview') === 'shortlist';
}
const latest = products.reduce((date, shoe) => shoe.deal && shoe.observedDate > date ? shoe.observedDate : date, '');
if (latest) {
  const time = banner.querySelector('time');
  time.dateTime = latest;
  time.textContent = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(latest + 'T00:00:00Z'));
  time.parentElement.hidden = false;
}
let seen = false;
try { seen = !!localStorage.getItem('weekly-shortlist-intro'); } catch {}

function show() {
  banner.hidden = false;
  if (window.Motion && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.Motion.animate(banner, { opacity: [0.75, 1], y: [5, 0] }, { duration: 0.2 });
  }
}
function updateIntro() {
  const preview = previewEnabled();
  invite.hidden = !preview;
  reopen.hidden = !preview;
  if (!preview) setFormOpen(false);
  if (location.pathname.startsWith('/shoe/') || document.querySelector('.picks-page') || (document.getElementById('home-title') && !preview && location.hash !== '#weekly-shortlist')) {
    banner.hidden = true;
    return;
  }
  if (seen) return;
  seen = true;
  show();
  try { localStorage.setItem('weekly-shortlist-intro', '1'); } catch {}
}
if (document.getElementById('app').firstElementChild) updateIntro();
if (location.hash === '#weekly-shortlist' || previewEnabled()) show();
document.addEventListener('catalog-rendered', updateIntro);
banner.querySelector('.shortlist-close').addEventListener('click', () => {
  banner.hidden = true;
  const target = document.querySelector('.card-details, .detail-back-link') || document.getElementById('app');
  target.focus({ preventScroll: true });
});
function setFormOpen(open) {
  form.hidden = !open;
  invite.setAttribute('aria-expanded', String(open));
  if (open) form.elements.email.focus({ preventScroll: true });
}
invite.addEventListener('click', () => setFormOpen(form.hidden));
reopen.addEventListener('click', () => {
  show();
  setFormOpen(true);
  banner.scrollIntoView({ block: 'center', behavior: 'instant' });
});
form.addEventListener('submit', event => {
  event.preventDefault();
  console.info('Weekly Shortlist signup submitted');
  form.reset();
  form.querySelector('[role=status]').textContent = 'Signup test complete. No email address was saved.';
});
