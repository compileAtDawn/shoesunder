const pageOrigins = new Set(['https://www.amazon.com', 'https://amazon.com']);
const imageOrigin = 'https://m.media-amazon.com';
const MiB = 1024 * 1024;

export function fetchRetailPage(input, options) {
  const url = new URL(input);
  if (!pageOrigins.has(url.origin) || url.username || url.password) {
    throw new Error('Unexpected retailer page origin');
  }
  return fetch(url.href, { ...options, redirect: 'error' });
}

export function fetchRetailImage(input, options) {
  const url = new URL(input);
  if (url.origin !== imageOrigin || url.username || url.password || !url.pathname.startsWith('/images/I/')) {
    throw new Error('Unexpected retailer image URL');
  }
  return fetch(url.href, { ...options, redirect: 'error' });
}

async function readBoundedBody(response, limit) {
  if (Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel();
    throw new Error('Retailer response exceeds size limit');
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of response.body ?? []) {
    length += chunk.byteLength;
    if (length > limit) throw new Error('Retailer response exceeds size limit');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, length);
}

export async function readRetailHtml(response) {
  return new TextDecoder().decode(await readBoundedBody(response, 16 * MiB));
}

export function readRetailImage(response) {
  return readBoundedBody(response, 8 * MiB);
}
