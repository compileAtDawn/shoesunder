export const colorSwatches = {
  Black: '#202124', White: '#fff', Gray: '#858991', Blue: '#3168bc', Brown: '#805039',
  Beige: '#dfc9a7', Red: '#c9383e', Pink: '#eb8cb2', Green: '#398354', Purple: '#8957af',
  Yellow: '#f5cd43', Orange: '#ed8435',
  Other: 'conic-gradient(#3168bc, #8957af, #eb8cb2, #f5cd43, #398354, #3168bc)'
};

// Retail colorways use both ordinary color names and names for dyes or materials.
const shades = new Map();
function addShade(color, names) {
  for (const name of names.split('|')) shades.set(name, color);
}
for (const [name, color] of Object.entries(colorSwatches)) {
  if (name !== 'Other') addShade(color, name.toLowerCase());
}
addShade(colorSwatches.Gray, 'grey|marblehead|concrete');
addShade('#efebe0', 'off white|cream white|sail|sea salt|bone|chalk|alumina|ivory|cream|coconut milk');
addShade('#e1dad0', 'coconut');
addShade('#b6a99c', 'chateau');
addShade('#b98d88', 'rose');
addShade('#d4c7ad', 'linen|crystal linen|sand|sanddrift|sandstone|hemp');
addShade('#b5a27e', 'khaki|cardboard|light orewood brown');
addShade('#bd8b54', 'gum medium brown|gum|tan|cognac');
addShade('#604535', 'chocolate|cocoa cream|cocoa crème|cocoa|espresso|coffee|tobacco|umber|chestnut|chipmunk|sepia');
addShade('#8d8074', 'taupe|mushroom|timberwolf|cave stone');
addShade('#41444a', 'charcoal|carbon|anthracite|graphite|ebony|blackened pearl|magnet|dark smoke grey|dark grey|iron grey');
addShade('#686b70', 'smoke grey|castlerock|gunsmoke|pencil point');
addShade('#c0c4c9', 'silver|aluminum|aluminium|platinum|photon dust|raincloud|nimbus cloud|summer fog|reflection|light grey|light gray|wolf grey');
addShade('#263553', 'navy|midnight|legend ink|obsidian|dark blue');
addShade('#7894b0', 'grey blue|slate|ashen slate|glacier blue|light blue|halo blue');
addShade('#3253a1', 'royal|cobalt blue|denim');
addShade('#497255', 'sage|tent green');
addShade('#6c7044', 'olive khaki|olive');
addShade('#358582', 'teal|ocean');
addShade('#a3cfba', 'mint');
addShade('#bddb45', 'volt|lime');
addShade('#8e354b', 'burgundy|maroon|cordovan|beetroot purple');
addShade('#d65352', 'scarlet|crimson');
addShade('#dc887f', 'coral|blush rose');
addShade('#c5a4d6', 'lavender|lilac');
addShade('#785799', 'violet|indigo');
addShade('#c4a04f', 'gold|golden yellow|ochre');
addShade('#c79080', 'rose gold');
addShade('#c66093', 'magenta|dragon fruit');
// Only explicit patterns get their own hatched sector alongside known colors.
addShade(null, 'multi|multicolor|multicolour|camo|leopard');
const namePattern = new RegExp(`\\b(?:${[...shades.keys()].sort((a, b) => b.length - a.length).join('|')})\\b`, 'g');
const hatch = 'repeating-linear-gradient(135deg, #fafafa 0 2px, #aaaeb4 2px 3px)';

export function colorwaySwatch(colorway) {
  if (!colorway?.trim()) return null;
  const colors = new Set();
  let hasUnmapped = false;
  for (const part of colorway.toLowerCase().replaceAll('-', ' ').split(/[/|,;+&]/)) {
    const name = part.trim();
    if (!name || /^(?:[a-z]*\d+|solid)$/i.test(name)) continue;
    const matches = [...name.matchAll(namePattern)];
    if (!matches.length) hasUnmapped = true;
    for (const [match] of matches) colors.add(shades.get(match));
  }
  const segments = [...colors];
  const split = segments.length > 1;
  hasUnmapped ||= !segments.length || colors.has(null);
  let background = segments[0] ?? hatch;
  if (split) {
    const stops = segments.map((color, i) =>
      `${color ?? 'transparent'} ${100 * i / segments.length}% ${100 * (i + 1) / segments.length}%`
    );
    background = `conic-gradient(${stops.join(', ')})`;
    if (colors.has(null)) background += `, ${hatch}`;
  }
  return { background, split, hasUnmapped };
}
