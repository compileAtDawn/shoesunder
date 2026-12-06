export function isBrowsePage(url) {
  return /^(?:\/[\w%-]+)?\/b(?:\/ref=[^/]*)?\/?$/.test(url.pathname) && /^\d+$/.test(url.searchParams.get('node') ?? '');
}

function nextPage(html, current) {
  const link = [...html.matchAll(/<a\b[^>]*>/gi)].find(([tag]) =>
    /\bclass=["'][^"']*\bs-pagination-next\b|\brel=["']next["']|\baria-label=["'](?:go to )?next page\b/i.test(tag) &&
    !/\bs-pagination-disabled\b|\baria-disabled=["']true["']/i.test(tag));
  if (!link && isBrowsePage(current)) {
    const all = /<a\b[^>]*\shref=(["'])([^"']+)\1[^>]*>\s*(?:<span\b[^>]*>\s*)?See all results\s*(?:<\/span>\s*)?<\/a>/i.exec(html);
    if (all) {
      const url = new URL(all[2].replaceAll('&amp;', '&'), current);
      if (url.origin === current.origin && !url.username && !url.password && /^\/s(?:\/ref=[^/]*)?$/.test(url.pathname) &&
          url.searchParams.get('rh')?.split(',').includes('n:' + current.searchParams.get('node'))) return url;
    }
  }
  if (!link) return null;
  const href = /\shref=(["'])(.*?)\1/i.exec(link[0])?.[2];
  if (!href) throw new Error('Missing next-page URL at ' + current);
  const url = new URL(href.replace(/&(?:amp|#38|#x26);/gi, '&'), current);
  if (url.origin !== current.origin || url.username || url.password || !(/^\/s(?:\/ref=[^/]*)?$/.test(url.pathname) || isBrowsePage(url))) {
    throw new Error('Unexpected pagination link at ' + current);
  }
  return url;
}

export function productLink(tag, current) {
  const href = /\shref=(["'])(.*?)\1/i.exec(tag)?.[2]?.replaceAll('&amp;', '&');
  if (!href || !URL.canParse(href, current)) return;
  const url = new URL(href, current);
  const asin = /^(?:\/[^/]+)?\/dp\/([A-Z0-9]{10})(?:\/|$)/.exec(url.pathname)?.[1];
  if (asin && url.origin === current.origin && !url.username && !url.password) return { asin, pageUrl: url.href };
}

function browseProducts(html, current) {
  const products = new Map();
  for (const [tag] of html.matchAll(/<a\b[^>]*\bclass="[^"]*\boctopus-pc-item-link\b[^"]*"[^>]*>/gi)) {
    const product = productLink(tag, current);
    if (product) products.set(product.asin, product);
  }
  return [...products.values()];
}

export function resultCardHtml(html, tag) {
  const div = /<\/?div\b[^>]*>/gi;
  div.lastIndex = tag.index + tag[0].length;
  let depth = 1;
  for (let match; (match = div.exec(html));) {
    depth += match[0][1] === '/' ? -1 : 1;
    if (!depth) return html.slice(tag.index, div.lastIndex);
  }
  return '';
}

// Amazon's Department refinement lists ancestors, the selected department,
// then its children. Only trust links inside that refinement and below the
// selection, or links whose node chain explicitly descends from our node.
export function childDepartmentNodes(html, current) {
  const section = /<div\b[^>]*\bid=["']departments(?:Refinements)?["'][^>]*>/i.exec(html);
  const list = section ? resultCardHtml(html, section) :
    /<ul\b[^>]*\baria-labelledby=["']n-title["'][^>]*>([\s\S]*?)<\/ul>/i.exec(html)?.[1];
  if (!list) return [];
  const parent = current.searchParams.get('node') ?? current.searchParams.get('rh')?.split(',')
    .filter(part => /^n:\d+$/.test(part)).at(-1)?.slice(2);
  const children = [];
  let belowSelection = false;
  for (const [row] of list.matchAll(/<li\b[^>]*>[\s\S]*?<\/li>/gi)) {
    const anchor = /<a\b[^>]*\shref=(["'])(.*?)\1[^>]*>/i.exec(row);
    if (!anchor) {
      if (/\ba-text-bold\b|aria-current=["'](?:page|true)["']/i.test(row)) belowSelection = true;
      continue;
    }
    const href = anchor[2].replace(/&(?:amp|#38|#x26);/gi, '&');
    if (!URL.canParse(href, current)) continue;
    const url = new URL(href, current);
    if (url.origin !== current.origin || url.username || url.password) continue;
    if (!isBrowsePage(url) && !/^\/s(?:\/ref=[^/]*)?$/.test(url.pathname)) continue;
    const parts = isBrowsePage(url) ? ['n:' + url.searchParams.get('node')] : (url.searchParams.get('rh') ?? '').split(',');
    if (!parts.every(part => /^n:\d+$/.test(part))) continue;
    const nodes = parts.map(part => part.slice(2));
    const node = nodes.at(-1);
    if (node === parent) {
      belowSelection = true;
      continue;
    }
    if (/\bs-navigation-item-parent\b|\bs-back-arrow\b|\bapb-browse-back-arrow-icon\b/i.test(row)) continue;
    if (parent && nodes.length > 1 && !nodes.slice(0, -1).includes(parent)) continue;
    if (!(belowSelection || (parent && nodes.slice(0, -1).includes(parent)))) continue;
    const label = row.replace(/<[^>]*>/g, ' ').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();
    children.push({ node, url: url.href, label: label || node });
  }
  return children;
}

// Keep only the URL and pagination history between reads. Many shoe departments
// can be open at once and each HTML page can be several megabytes.
export function searchResultPages(firstUrl, loadPage) {
  const visited = new Set();
  const numbers = new Set();
  let url = new URL(firstUrl);
  let paginationError;
  async function next() {
    if (paginationError) throw paginationError;
    if (!url) return { done: true };
    const number = url.searchParams.get('page') || (visited.size ? null : '1');
    const pageKey = (isBrowsePage(url) ? 'browse:' : 'search:') + number;
    if (visited.has(url.href) || (number && numbers.has(pageKey))) throw new Error('Repeated search page at ' + url);
    visited.add(url.href);
    if (number) numbers.add(pageKey);
    const page = number || String(visited.size);
    const html = await loadPage(url.href);
    const tags = [...html.matchAll(/<div\b[^>]*\bdata-component-type="s-search-result"[^>]*>/g)];
    const browse = isBrowsePage(url) ? browseProducts(html, url) : [];
    const departments = url.searchParams.has('k') ? [] : childDepartmentNodes(html, url);
    const sourceUrl = url.href;
    try { url = nextPage(html, url); } catch (error) { paginationError = error; }
    if (!tags.length && !browse.length && !/\b(?:no results for|did not match any products)\b/i.test(html) &&
        !departments.length && !url) {
      throw new Error('No readable search results at ' + sourceUrl);
    }
    return { done: false, value: { html, tags, browse, departments, sourceUrl, page } };
  }
  return { next, get hasMore() { return Boolean(url || paginationError); }, [Symbol.asyncIterator]() { return this; } };
}
