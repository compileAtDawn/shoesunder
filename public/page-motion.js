let observer;
let mastheadPlayed = false;

export function animatePage(root, path, updatingCatalog) {
  observer?.disconnect();
  if (!window.Motion || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const mobile = matchMedia('(max-width: 740px)').matches;
  const { animate, stagger } = window.Motion;
  function enter(elements, keyframes, delay = 0) {
    if (elements.length) animate(elements, keyframes, { duration: mobile ? 0.22 : 0.38, ease: [0.2, 0.8, 0.2, 1], delay });
  }

  if (!mastheadPlayed) {
    if (!mobile) enter(document.querySelectorAll('.masthead-brand, .nav-trigger'), { opacity: [0, 1], y: [-10, 0] }, stagger(0.05));
    mastheadPlayed = true;
  }

  if (path === '/today') {
    enter(root.querySelectorAll('.picks-lead h1, .picks-lead p, .picks-lead-actions'), { opacity: [0, 1], x: [mobile ? -8 : -20, 0] }, stagger(mobile ? 0.025 : 0.055));
  } else if (path.startsWith('/shoe/')) {
    enter(root.querySelectorAll('.detail-copy > .eyebrow, .detail-copy h1, .detail-price'), { opacity: [0, 1], y: [mobile ? 6 : 16, 0] }, stagger(mobile ? 0.025 : 0.06));
  } else {
    if (!mobile) enter(root.querySelectorAll('.catalog-intro h1:not(.sr-only), .results-line'), { opacity: [0.4, 1], y: [updatingCatalog ? 5 : 12, 0] });
    if (!mobile && !updatingCatalog) enter(document.querySelectorAll('.filter-controls > details'), { opacity: [0.5, 1], y: [-8, 0] }, stagger(0.025));
  }

  observer = new IntersectionObserver(entries => {
    let order = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting || !entry.target.isConnected) continue;
      observer.unobserve(entry.target);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) continue;
      const featured = entry.target.matches('.picks-card');
      const frames = featured ? { opacity: [mobile ? 0.8 : 0.3, 1], scale: [mobile ? 0.985 : 0.95, 1] }
        : { opacity: [mobile ? 0.8 : 0.35, 1], translateY: [mobile ? 5 : updatingCatalog ? 8 : 18, 0] };
      enter([entry.target], frames, mobile ? 0 : Math.min(order++, 5) * 0.035);
    }
  }, { rootMargin: mobile ? '0px 0px 40px' : '0px' });
  for (const section of root.querySelectorAll('.product-card, .detail-facts, .detail-sizes, .detail-actions, .pagination, .empty-state')) observer.observe(section);
  const footer = document.querySelector('.footer-inner');
  if (footer) observer.observe(footer);
}
