// Apply a named palette before the stylesheets load. Palette values live in theme.css.
const root = document.documentElement;
const storageKey = 'shoesunder-theme';
const validName = name => /^[a-z][a-z0-9-]*$/.test(name);
const queryName = new URLSearchParams(location.search).get('theme');

let savedName;
try { savedName = localStorage.getItem(storageKey); } catch { /* Storage may be unavailable. */ }
const initialName = validName(queryName || '') ? queryName : validName(savedName || '') ? savedName : 'default';
root.dataset.theme = initialName;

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
    if (!validName(name)) throw new TypeError('Theme names use lowercase letters, numbers, and hyphens.');
    root.dataset.theme = name;
    try { localStorage.setItem(storageKey, name); } catch { /* Keep the active theme for this page. */ }
    syncBrowserColor();
  },
  reset() {
    root.dataset.theme = 'default';
    try { localStorage.removeItem(storageKey); } catch { /* Keep the default theme for this page. */ }
    syncBrowserColor();
  }
};

document.addEventListener('DOMContentLoaded', syncBrowserColor, { once: true });
