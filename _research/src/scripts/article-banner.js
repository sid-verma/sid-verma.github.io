const banner = document.querySelector('[data-sequence-hero]');
const motion = window.matchMedia('(min-width: 1100px) and (prefers-reduced-motion: no-preference)');

if (banner) {
  const frame = banner.parentElement;
  let fadeStart = 0;
  let fadeEnd = 0;
  let faded = false;
  let animation = 0;

  function measure() {
    fadeEnd = Math.min(500, frame.getBoundingClientRect().bottom + window.scrollY);
    fadeStart = Math.min(100, fadeEnd / 5);
    faded = false;
    schedule();
  }

  function schedule() {
    if (animation || (faded && window.scrollY >= fadeEnd)) return;
    animation = requestAnimationFrame(() => {
      animation = 0;
      const scroll = Math.max(0, window.scrollY);
      const progress = Math.max(0, Math.min(1, (scroll - fadeStart) / Math.max(1, fadeEnd - fadeStart)));
      faded = progress === 1;
      frame.style.setProperty('--article-scroll-opacity', String(1 - progress));
      // The document moves up at 1×. Cancel three quarters of that motion so the artwork moves at 0.25×.
      banner.style.setProperty('--article-art-offset', `${Math.min(scroll, fadeEnd) * 0.75}px`);
    });
  }

  const observer = new ResizeObserver(measure);
  function syncMotion() {
    if (motion.matches) {
      observer.observe(frame);
      measure();
      window.addEventListener('scroll', schedule, { passive: true });
    } else {
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      cancelAnimationFrame(animation);
      animation = 0;
      banner.style.removeProperty('--article-art-offset');
      frame.style.removeProperty('--article-scroll-opacity');
      faded = false;
    }
  }

  motion.addEventListener('change', syncMotion);
  syncMotion();
}
