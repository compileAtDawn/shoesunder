import { products } from './catalog.js';

// Four curated editions rotate at 00:00 UTC. Each has two shoes for each
// audience, in display order. Update the ASINs when the observed catalog changes.
export const featuredEditions = [
  [
    'B0C2JZMCPC', 'B099TDHQT6', 'B0FBM6CRNV', 'B0014C0LUC',
    'B0FW9V73YM', 'B0DM3LB462', 'B0979H42WY', 'B01011RMIA'
  ],
  [
    'B0F8YK9F5V', 'B0BHPPPRW7', 'B0CN2RDT4Y', 'B013IBO206',
    'B0FQJJ7SYH', 'B0CFN4QH37', 'B0F14KVMRC', 'B0FPSPHSL3'
  ],
  [
    'B09NMJKNDS', 'B09XBVM335', 'B0963YRFFB', 'B0F4MB2JRC',
    'B0GPWLTT46', 'B0G2RN89YM', 'B09ZTXXP4G', 'B0DK2FW4D5'
  ],
  [
    'B0DJV4GNV1', 'B0DM37H7G6', 'B0CT2H5CZZ', 'B0G2RJ6NJ9',
    'B0F4LXQQ38', 'B004LBKDY2', 'B0F165D6SG', 'B01A6LTSUK'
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
