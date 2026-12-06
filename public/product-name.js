// Match whole audience labels, including Amazon's grouped forms such as
// “Unisex-Adult”, “for Men and Women” and “(Little Kid/Big Kid)”.
const audienceWord = String.raw`(?:unisex|adults?|(?:wo)?men|ladies|male|female|(?:big[ -]|little[ -])?(?:kids?|boys?|girls?)|toddlers?|bab(?:y|ies)|infants?|youth|children(?!['’]s\s+place\b)|child|grade[ -]school(?:\s+size)?)`;
const audience = audienceWord + String.raw`(?:['’]s|s)?\b['’]?`;
const joinAudience = String.raw`(?:\s*(?:[/,&-]|\band\b|\bor\b)\s*|\s+)`;
const audienceLabels = new RegExp(String.raw`(?<![\w-])(?:for\s+)?${audience}(?:${joinAudience}${audience})*`, 'gi');

const categoryLabels = {
  Boots: /\b(?:boots?|booties?)\b/gi,
  Slides: /\bslides?\b/gi,
  Running: /\brunning\b/gi,
  Outdoor: /\boutdoor\b/gi,
  Everyday: /\beveryday\b/gi
};

function tidyName(text) {
  return text.replace(/\(\s*\)|\[\s*\]/g, ' ')
    .replace(/\s+([,:;)])/g, '$1')
    .replace(/([,:;|])(?:\s*[,;:|])+/g, '$1')
    .replace(/(\s[-–—])(?:\s+[-–—])+(?=\s)/g, '$1')
    .replace(/^[\s,.:;|/–—-]+|[\s,.:;|/–—-]+$/g, '')
    .replace(/^(?:with|for)\s+/i, '')
    .replace(/\s+/g, ' ').trim();
}

function withoutBrandPrefix(text, brand) {
  if (brand && text.toLowerCase().startsWith(brand.toLowerCase()) &&
      (!text[brand.length] || /[\s,:|–—-]/.test(text[brand.length]))) {
    return tidyName(text.slice(brand.length));
  }
  return text;
}

export function productName({ brand, title, category, asin }) {
  const label = brand === 'Unspecified' ? '' : brand;
  let model = withoutBrandPrefix(title.trim(), label);
  model = withoutBrandPrefix(tidyName(model.replace(audienceLabels, ' ')), label);
  model = model.replace(/\b(?:running[\s-]+)?(?:shoes?|sneakers?)\b/gi, ' ');
  if (categoryLabels[category]) model = model.replace(categoryLabels[category], ' ');
  model = withoutBrandPrefix(tidyName(model), label);
  return [label, model].filter(Boolean).join(' ') || `Style ${asin}`;
}
