// Apply a named palette before the stylesheets load. Palette values live in theme.css.
const root = document.documentElement;
const storageKey = 'shoesunder-theme';
const themes = ['default', 'blue', 'teal', 'forest', 'violet'];
const validName = name => themes.includes(name);
const queryName = new URLSearchParams(location.search).get('theme');

let savedName;
try { savedName = localStorage.getItem(storageKey); } catch { /* Storage may be unavailable. */ }
const initialName = validName(queryName || '') ? queryName : validName(savedName || '') ? savedName : 'default';
root.dataset.theme = initialName;
root.style.colorScheme = 'light';

const syncPicker = () => {
  for (const button of document.querySelectorAll('[data-theme-choice]')) {
    const selected = button.dataset.themeChoice === root.dataset.theme;
    button.setAttribute('aria-pressed', String(selected));
    button.querySelector('.theme-choice-check').textContent = selected ? '✓' : '';
  }
  const current = document.querySelector('#theme-current');
  if (current) current.textContent = document.querySelector('[data-theme-choice][aria-pressed="true"] .theme-choice-name')?.textContent || 'Coral';
};

const syncBrowserColor = () => {
  const styles = getComputedStyle(root);
  const color = styles.getPropertyValue('--su-canvas').trim();
  const meta = document.querySelector('meta[name="theme-color"]');
  if (color && meta) meta.content = color;
  const brand = styles.getPropertyValue('--su-brand').trim();
  const surface = styles.getPropertyValue('--su-surface').trim();
  const icon = document.querySelector('link[rel="icon"]');
  if (brand && surface && icon) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect x="1" y="1" width="46" height="46" rx="14" fill="${brand}"/><path d="M9 30c6 0 10-4 12-12l5 2c1 5 5 8 11 9 3 1 4 3 3 6-1 2-3 3-6 3H13c-4 0-6-3-4-8Z" fill="${surface}"/><path d="M12 34h25M22 22l6 3m-8 1 6 3" fill="none" stroke="${brand}" stroke-width="2" stroke-linecap="round"/></svg>`;
    icon.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }
};

window.ShoesUnderTheme = {
  get: () => root.dataset.theme,
  set(name) {
    if (!validName(name)) throw new TypeError(`Unknown theme: ${name}`);
    root.dataset.theme = name;
    root.style.colorScheme = 'light';
    try { localStorage.setItem(storageKey, name); } catch { /* Keep the active theme for this page. */ }
    if (new URLSearchParams(location.search).has('theme')) {
      const url = new URL(location.href);
      url.searchParams.delete('theme');
      history.replaceState(history.state, '', url.pathname + url.search + url.hash);
    }
    syncBrowserColor();
    syncPicker();
  },
  reset() {
    this.set('default');
    try { localStorage.removeItem(storageKey); } catch { /* Keep Coral for this page. */ }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  syncBrowserColor();
  syncPicker();
  const picker = document.querySelector('#theme-picker');
  picker?.addEventListener('click', event => {
    const choice = event.target.closest('[data-theme-choice]');
    if (!choice) return;
    window.ShoesUnderTheme.set(choice.dataset.themeChoice);
    picker.open = false;
    picker.querySelector('summary').focus();
  });
  document.addEventListener('click', event => {
    if (picker?.open && !picker.contains(event.target)) picker.open = false;
  });
  picker?.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      picker.open = false;
      picker.querySelector('summary').focus();
    }
  });
}, { once: true });
