// Shared drawing coordinates keep the artwork aligned in menus and on product tiles.
export function illustration(shapes) {
  return `<svg viewBox="0 0 40 28" aria-hidden="true" focusable="false" fill="none"
    stroke="#262626" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">${shapes}</svg>`;
}
