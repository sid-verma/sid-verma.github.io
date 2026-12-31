/* Pixels gallery: carousel, grid, list and fullscreen views over one list of figures. */
(() => {
  const root = document.querySelector('.pixels');
  const frames = root && root.querySelector('[data-pixels-frames]');
  if (!frames) return;
  const views = root.querySelector('[data-pixels-views]');
  const arrows = root.querySelector('[data-pixels-arrows]');
  const viewer = root.querySelector('[data-pixels-viewer]');
  const items = [...frames.querySelectorAll('.pixels__frame')];
  const VIEWS = ['carousel', 'grid', 'list'];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const behavior = () => (reduce.matches ? 'auto' : 'smooth');
  let view = 'carousel';

  // Carousel bleed: distance from the content column to the viewport edge, excluding the scrollbar.
  const measureBleed = () => {
    const width = root.getBoundingClientRect().width;
    const bleed = Math.max(14, (document.documentElement.clientWidth - width) / 2);
    root.style.setProperty('--pixels-bleed', `${bleed}px`);
  };
  new ResizeObserver(measureBleed).observe(document.documentElement);
  measureBleed();

  const setView = (next, { record = true } = {}) => {
    if (!VIEWS.includes(next)) next = 'carousel';
    const changed = next !== view || !frames.dataset.view;
    view = next;
    if (changed && frames.dataset.view && !reduce.matches) {
      frames.classList.add('is-switching');
      requestAnimationFrame(() => requestAnimationFrame(() => frames.classList.remove('is-switching')));
    }
    frames.dataset.view = view;
    const carousel = view === 'carousel';
    arrows.hidden = !carousel;
    if (carousel) { frames.tabIndex = 0; frames.setAttribute('role', 'region'); frames.scrollLeft = 0; }
    else { frames.removeAttribute('tabindex'); frames.removeAttribute('role'); }
    views.querySelectorAll('button[data-view]:not([data-view="fullscreen"])').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.view === view));
    });
    if (record) {
      const url = new URL(location.href);
      if (view === 'carousel') url.searchParams.delete('view'); else url.searchParams.set('view', view);
      history.replaceState(history.state, '', url);
    }
  };

  // Carousel stepping: snap to the neighbouring frame relative to the content edge.
  const step = direction => {
    const edge = frames.getBoundingClientRect().left + parseFloat(getComputedStyle(frames).scrollPaddingLeft || 0);
    const lefts = items.map(item => item.getBoundingClientRect().left - edge);
    const target = direction > 0 ? lefts.find(left => left > 2) : [...lefts].reverse().find(left => left < -2);
    if (target !== undefined) frames.scrollBy({ left: target, behavior: behavior() });
  };
  arrows.addEventListener('click', event => {
    const button = event.target.closest('[data-step]');
    if (button) step(Number(button.dataset.step));
  });
  frames.addEventListener('keydown', event => {
    if (view !== 'carousel' || event.target !== frames) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
    }
  });

  // Fullscreen viewer
  const viewerImage = viewer.querySelector('img');
  const count = viewer.querySelector('.pixels-viewer__count');
  const caption = viewer.querySelector('.pixels-viewer__caption');
  const description = viewer.querySelector('.pixels-viewer__description');
  let index = 0;
  let revision = 0;
  let returnFocus = null;

  const show = next => {
    index = (next + items.length) % items.length;
    const item = items[index];
    const source = item.querySelector('img');
    const token = ++revision;
    count.textContent = `${index + 1} / ${items.length}`;
    caption.textContent = item.querySelector('.pixels__caption').textContent.trim();
    const text = item.querySelector('.pixels__description');
    description.textContent = text ? text.textContent.trim() : '';
    const swap = () => {
      if (token !== revision) return;
      viewerImage.src = source.currentSrc || source.src;
      viewerImage.alt = source.alt;
      viewerImage.classList.remove('is-out');
    };
    if (!viewerImage.getAttribute('src') || reduce.matches) { swap(); return; }
    viewerImage.classList.add('is-out');
    const next_ = new Image();
    next_.src = source.currentSrc || source.src;
    next_.decode().catch(() => {}).then(swap);
  };

  const open = (start, trigger) => {
    returnFocus = trigger || document.activeElement;
    viewerImage.removeAttribute('src');
    show(start);
    viewer.showModal();
    viewer.focus();
    document.documentElement.classList.add('pixels-lock');
    requestAnimationFrame(() => viewer.classList.add('is-in'));
  };
  const close = () => { if (viewer.open) viewer.close(); };
  viewer.addEventListener('close', () => {
    viewer.classList.remove('is-in');
    document.documentElement.classList.remove('pixels-lock');
    if (returnFocus && document.contains(returnFocus)) returnFocus.focus();
  });
  viewer.addEventListener('click', event => {
    const stepButton = event.target.closest('[data-viewer-step]');
    if (stepButton) show(index + Number(stepButton.dataset.viewerStep));
    else if (event.target.closest('[data-viewer-close]')) close();
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') { event.preventDefault(); show(index + 1); }
    else if (event.key === 'ArrowLeft') { event.preventDefault(); show(index - 1); }
  });
  let touchX = null;
  let touchY = 0;
  viewer.addEventListener('touchstart', event => { touchX = event.touches[0].clientX; touchY = event.touches[0].clientY; }, { passive: true });
  viewer.addEventListener('touchend', event => {
    if (touchX === null) return;
    const dx = event.changedTouches[0].clientX - touchX;
    const dy = event.changedTouches[0].clientY - touchY;
    touchX = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(index + (dx < 0 ? 1 : -1));
  }, { passive: true });

  frames.addEventListener('click', event => {
    const link = event.target.closest('a[data-index]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    open(Number(link.dataset.index), link);
  });

  views.addEventListener('click', event => {
    const button = event.target.closest('button[data-view]');
    if (!button) return;
    if (button.dataset.view === 'fullscreen') open(0, button);
    else setView(button.dataset.view);
  });

  // Entrance fade for frames as they come into view
  const reveal = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      reveal.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -4% 0px' });

  setView(new URLSearchParams(location.search).get('view') || 'carousel', { record: false });
  views.hidden = false;
  root.dataset.ready = '';
  items.forEach(item => reveal.observe(item));
})();
