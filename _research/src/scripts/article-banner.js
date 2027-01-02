const banner = document.querySelector('[data-sequence-hero]');
const motion = window.matchMedia('(min-width: 1100px) and (prefers-reduced-motion: no-preference)');

if (banner) {
  const frame = banner.parentElement;
  let frameEnd = 0;
  let animation = 0;

  function measure() {
    frameEnd = frame.getBoundingClientRect().bottom + window.scrollY;
    schedule();
  }

  function schedule() {
    if (animation || window.scrollY >= frameEnd) return;
    animation = requestAnimationFrame(() => {
      animation = 0;
      // The document moves up at 1×. Cancel three quarters of that motion so the artwork moves at 0.25×.
      banner.style.setProperty('--article-art-offset', `${Math.max(0, window.scrollY) * 0.75}px`);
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
    }
  }

  motion.addEventListener('change', syncMotion);
  syncMotion();
}
