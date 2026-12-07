import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

const informationPages = new Map(Object.entries({
  about: {
    title: 'About ShoesUnder',
    lead: 'ShoesUnder helps you find discounted shoes on Amazon in your size and budget. Every offer includes the price and the date ShoesUnder saw it.',
    sections: [
      ['Find a pair in your budget', 'Start with <a href="/50">shoes under $50</a> or <a href="/">browse all deals</a>. Choose a size to see offers with a recorded price for that size. Open a pair to check its color and the date of the price check.'],
      ['Compare the offer', 'Some pairs cost less than Amazon’s listed reference price. Others qualify because Amazon showed a coupon. The <a href="/editorial-standard">editorial standard</a> explains how each offer earns its place.'],
      ['Browse today’s picks', '<a href="/today">Today’s Picks</a> rotates through shortlists from the catalog. Each pair keeps its original price-check date when it appears in a new selection.']
    ]
  },
  'editorial-standard': {
    title: 'Editorial standard',
    lead: 'A shoe qualifies when Amazon shows a price and evidence of savings for that listing. ShoesUnder checks the product identifier and matches the photo before adding the offer to the grid.',
    sections: [
      ['When a lower price qualifies', 'Amazon must show a list or typical price above the observed selling price. ShoesUnder names that comparison and rounds the savings to the nearest whole percent. A $45 pair with a $60 list price qualifies at 25% off.'],
      ['When a coupon qualifies', 'Amazon must show a coupon with a stated percentage. The catalog displays the price before the coupon. Check whether your size and color qualify, then clip the coupon on Amazon.'],
      ['What the date and size mean', 'The date on a shoe page tells you when ShoesUnder saw the price. If a price belongs to a specific size and color, the listing identifies that pair. Other recorded sizes can carry different prices.'],
      ['How listings change', 'A full catalog check removes offers ShoesUnder can no longer confirm. A partial check updates the pairs it reaches, so other listings keep their earlier dates. For a mismatch, see the <a href="/contact">correction details</a>.']
    ]
  },
  'affiliate-disclosure': {
    title: 'Affiliate disclosure',
    lead: 'ShoesUnder currently earns no referral commission through its Amazon product links. Each “View on Amazon” link goes directly to the product without an affiliate tag.',
    sections: [
      ['How links and prices work', 'An affiliate tag identifies the site that referred a shopper so a retailer can credit a qualifying purchase. The amount shown on ShoesUnder comes from the dated Amazon listing. Amazon shows the current price for the pair you select.'],
      ['How offers qualify', 'The catalog includes a pair when its listing shows a qualifying discount or percentage coupon. Read the <a href="/editorial-standard">editorial standard</a> for the evidence behind each offer.']
    ]
  },
  privacy: {
    title: 'Privacy',
    lead: 'You can browse ShoesUnder without an account. Your browser remembers whether you’ve seen the catalog introduction. Amazon handles your account and payment details if you buy a pair.',
    sections: [
      ['What your browser remembers', 'ShoesUnder saves a local setting after showing the introduction. Clearing site data in your browser resets it. Your search and filter choices appear in the page address, so anyone you share it with can see those choices.'],
      ['Requests to the site', 'When you open a page, the hosting service receives your internet address and the address you requested. Cloudflare delivers the public preview. Its <a href="https://www.cloudflare.com/privacypolicy/">privacy policy</a> describes how it handles visitor data.'],
      ['Email signup preview', 'The test form accepts a sample address and clears it when you submit. The address stays in your browser and the form sends no email.'],
      ['When you open Amazon', 'Amazon applies its own privacy practices when you follow a product link. See <a href="https://www.amazon.com/privacy">Amazon’s Privacy Notice</a> for details about orders and browsing on Amazon. The <a href="/contact">contact page</a> lists the status of the ShoesUnder inbox.']
    ]
  },
  terms: {
    title: 'Terms of use',
    lead: 'Use ShoesUnder to compare recorded shoe offers. Before you place an order, check the price and terms for your selected pair on Amazon.',
    sections: [
      ['Prices and availability', 'Each listing describes an offer on the date shown. A seller can change the price or withdraw a coupon. The price in your Amazon cart depends on the size, color and seller you choose.'],
      ['Orders and returns', 'You place your order on Amazon. Amazon and the seller set the shipping and return terms for that order. Open <a href="https://www.amazon.com/your-orders">Your Orders on Amazon</a> for help with a purchase.'],
      ['Product names and photos', 'ShoesUnder uses product names and images to identify the listed pair. The respective owners retain their rights to their names, trademarks and photos.'],
      ['Listing corrections', 'If a link opens the wrong shoe or an offer has changed, the <a href="/contact">contact page</a> explains which details identify the listing.']
    ]
  },
  contact: {
    title: 'Contact ShoesUnder',
    lead: 'The ShoesUnder inbox is still in testing. For delivery updates, returns or refunds, you can reach the seller through your Amazon order.',
    sections: [
      ['Email availability', '<span translate="no"><!--email_off-->hello@shoesunder.us<!--/email_off--></span> is a test address. The inbox is inactive, so it can’t receive corrections or privacy requests yet.'],
      ['Details for a correction', 'The shoe name and ShoesUnder page address identify the listing. For a price or coupon mismatch, include the size, color and price-check date shown on the page.'],
      ['Help with an Amazon order', 'Open <a href="https://www.amazon.com/your-orders">Your Orders on Amazon</a> and select your purchase for delivery updates or a return. Amazon and the seller have access to your order details.']
    ]
  }
}));

function renderInformationPage(slug, shell) {
  const page = informationPages.get(slug);
  // Reuse the storefront masthead and footer, including their navigation links.
  const header = shell.match(/<header class="site-header">[\s\S]*?<\/header>/)[0];
  const footer = shell.match(/<footer class="footer">[\s\S]*?<\/footer>/)[0];
  const head = shell.slice(0, shell.indexOf('</head>'))
    .replace(/  <script(?![^>]*src="\/navigation\.js)[^\n]+\n/g, '')
    .replace(/(<meta name="theme-color" content=")[^"]+/, '$1#ffffff')
    .replace(/<title>[^<]+<\/title>/, `<title>${page.title} | ShoesUnder</title>`)
    .replace(/(<meta name="description" content=")[^"]+/, (_, start) => start + page.lead);
  const sections = page.sections.map(([title, body]) =>
    `<section><h2>${title}</h2><p>${body}</p></section>`).join('\n      ');
  const currentLink = `href="/${slug}"`;
  const topLink = shell.match(/<a class="go-to-top"[^\n]+<\/a>/)[0];
  return `${head}  <noscript><style>.nav-trigger { display: none; }</style></noscript>
</head>
<body id="top" class="information-page">
  <a class="skip-link" href="#content">Skip to content</a>
  ${header.replaceAll(currentLink, currentLink + ' aria-current="page"')}
  <main id="content" class="information-layout wrap" tabindex="-1">
    <div class="information-intro">
      <a class="information-back" href="/deals"><span aria-hidden="true">←</span> All deals</a>
      <h1>${page.title}</h1>
      <p>${page.lead}</p>
    </div>
    <div class="information-sections">
      ${sections}
    </div>
  </main>
  ${footer.replaceAll(currentLink, currentLink + ' aria-current="page"')}
  ${topLink}
</body>
</html>
`;
}

export async function writeInformationPages(root) {
  const shell = await readFile(join(root, 'index.html'), 'utf8');
  await Promise.all(Array.from(informationPages.keys(), async slug => {
    const dir = join(root, slug);
    await mkdir(dir, { recursive: true });
    const temporary = join(dir, `index-${randomUUID()}.tmp`);
    await writeFile(temporary, renderInformationPage(slug, shell));
    await rename(temporary, join(dir, 'index.html'));
  }));
}
