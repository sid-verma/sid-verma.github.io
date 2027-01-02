const banner = document.querySelector('[data-article-banner]');
const slot = banner?.querySelector('.article-banner__slot');
const artwork = slot?.querySelector('[data-sequence-hero]');
const motion = window.matchMedia('(min-width: 1100px) and (prefers-reduced-motion: no-preference)');

if (banner && slot && artwork) {
  const labels = [...banner.parentElement.querySelectorAll('.article-columns__header > *, .article-tools > section')];
  let frameRequest = 0;
  let distance = 500;
  let lastScroll = -1;

  function setOverlayInk(opacity) {
    const bounds = artwork.getBoundingClientRect();
    const overlays = labels.map(label => {
      const rect = label.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + Math.min(rect.height / 2, 16);
      return opacity >= 0.6 && x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
    });
    labels.forEach((label, index) => {
      const state = overlays[index] ? 'on' : 'off';
      if (label.dataset.bannerOverlap !== state) label.dataset.bannerOverlap = state;
    });
  }

  function paint() {
    frameRequest = 0;
    const scroll = Math.min(distance, Math.max(0, window.scrollY));
    if (scroll === lastScroll) return;
    lastScroll = scroll;

    const progress = scroll / distance;
    // Let the edges soften first, then dissolve the softened artwork into the page.
    const blur = Math.min(1, progress / 0.48);
    const fade = Math.max(0, (progress - 0.08) / 0.92);
    const opacity = (1 - fade) ** 2;
    setOverlayInk(opacity);
    banner.dataset.bannerMotion = progress === 0 ? 'rest' : progress === 1 ? 'gone' : 'active';
    banner.style.setProperty('--article-banner-blur', `${(3.75 * blur).toFixed(2)}px`);
    banner.style.setProperty('--article-blur-core', `${120 - 143 * blur}%`);
    banner.style.setProperty('--article-fade-core', `${120 - 142 * fade}%`);
    banner.style.setProperty('--article-blur-right', `${110 - 34 * blur}%`);
    banner.style.setProperty('--article-fade-right', `${110 - 36 * fade}%`);
    banner.style.setProperty('--article-banner-opacity', String(opacity));
  }

  function schedule() {
    if (frameRequest || (lastScroll === distance && window.scrollY >= distance)) return;
    frameRequest = requestAnimationFrame(paint);
  }

  function measure() {
    const bounds = slot.getBoundingClientRect();
    banner.style.setProperty('--article-banner-top', `${bounds.top + window.scrollY}px`);
    banner.style.setProperty('--article-banner-left', `${bounds.left}px`);
    banner.style.setProperty('--article-banner-stage-width', `${bounds.width}px`);
    distance = Math.max(1, Math.min(500, bounds.height));
    lastScroll = -1;
    if (motion.matches) paint();
    else setOverlayInk(1);
  }

  const observer = new ResizeObserver(measure);
  function syncMotion() {
    observer.observe(slot);
    if (motion.matches) {
      measure();
      const header = document.querySelector('.lw-header');
      if (header) observer.observe(header);
      window.addEventListener('scroll', schedule, { passive: true });
    } else {
      window.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frameRequest);
      frameRequest = 0;
      delete banner.dataset.bannerMotion;
      measure();
    }
  }

  motion.addEventListener('change', syncMotion);
  syncMotion();
}
