import { products } from './catalog.js';

// Four curated editions rotate at 00:00 UTC. Each has two shoes for each
// audience, in display order. Update the ASINs when the observed catalog changes.
export const featuredEditions = [
  [
    'B0C2JZMCPC', 'B099TDHQT6', 'B0FBM6CRNV', 'B0DH5C6S14',
    'B0FW9V73YM', 'B0DM3LWN98', 'B0G2SY55PH', 'B082VYWWBN'
  ],
  [
    'B0F8YK9F5V', 'B0CKMQBKW4', 'B0CKM9DNGD', 'B013IBO23I',
    'B0FQJJ7SYH', 'B0CFN4QH37', 'B0F6VV6SD7', 'B0FZ7XDHYH'
  ],
  [
    'B0FN7ML1NH', 'B09XBVM335', 'B0963ZTWRJ', 'B0F4MB2JRC',
    'B0GPWLTT46', 'B0G2RLTS9C', 'B09ZTXXP4G', 'B0DQ2GV9ZK'
  ],
  [
    'B0DJV4GNV1', 'B0C34V289Q', 'B096413Y5K', 'B0G2RJ6NJ9',
    'B0FXN4LH32', 'B0DYL4GLPH', 'B0CX5GRNVL', 'B0F9RXBK57'
  ]
];

export const featuredAsins = featuredEditions.flat();
const byAsin = new Map(products.map(product => [product.asin, product]));
const dayMs = 24 * 60 * 60 * 1000;
const firstDay = Math.floor(Date.UTC(2026, 11, 6) / dayMs);

export function picksDay(now = Date.now()) {
  return Math.floor(now / dayMs);
}

export function picksForDate(now = Date.now()) {
  const index = ((picksDay(now) - firstDay) % featuredEditions.length + featuredEditions.length) % featuredEditions.length;
  return featuredEditions[index]
    .map(asin => byAsin.get(asin))
    .filter(product => product?.deal && product.image);
}

export function nextPicksCountdown(now = Date.now()) {
  const seconds = Math.ceil((dayMs - ((now % dayMs) + dayMs) % dayMs) / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  return [hours, minutes, remainingSeconds].map(value => String(value).padStart(2, '0')).join(':');
}
