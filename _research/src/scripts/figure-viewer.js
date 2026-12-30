const figures = [...document.querySelectorAll('[data-article-figure]')];
if (figures.length) {
  const dialog = document.createElement('dialog');
  dialog.className = 'article-dialog figure-viewer';
  dialog.setAttribute('aria-label', 'Enlarged article figure');
  dialog.innerHTML = `<div class="figure-viewer__toolbar"><p data-figure-title></p><div><button type="button" data-zoom-out aria-label="Zoom out">−</button><output data-zoom-level aria-live="polite">100%</output><button type="button" data-zoom-in aria-label="Zoom in">+</button><button type="button" data-zoom-reset>Fit</button><button type="button" data-figure-close aria-label="Close figure">×</button></div></div><div class="figure-viewer__layout"><div class="figure-viewer__viewport" tabindex="0" aria-label="Figure canvas. Scroll to pan when enlarged."><div class="figure-viewer__surface"><img alt="" /></div></div><div class="figure-viewer__aside"><p data-figure-caption></p><a data-figure-original target="_blank" rel="noopener">Open SVG ↗</a><nav aria-label="Figure navigation"><button type="button" data-figure-previous aria-label="Previous figure">←</button><span data-figure-counter></span><button type="button" data-figure-next aria-label="Next figure">→</button></nav></div></div>`;
  document.body.append(dialog);
  const viewport = dialog.querySelector('.figure-viewer__viewport');
  const surface = dialog.querySelector('.figure-viewer__surface');
  const image = dialog.querySelector('img');
  let active = 0;
  let scale = 1;
  let ratio = 1;
  let returnFocus;
  const find = selector => dialog.querySelector(selector);
  function zoom(value) {
    scale = Math.min(4, Math.max(1, value));
    const fit = Math.min(viewport.clientWidth, viewport.clientHeight * ratio);
    surface.style.width = `${Math.max(1, fit) * scale}px`;
    find('[data-zoom-level]').textContent = `${Math.round(scale * 100)}%`;
    find('[data-zoom-out]').disabled = scale <= 1;
    find('[data-zoom-in]').disabled = scale >= 4;
  }
  function show(index) {
    active = index;
    const source = figures[index].querySelector('img');
    const caption = figures[index].querySelector('figcaption');
    image.src = source.currentSrc || source.src;
    image.alt = source.alt;
    ratio = Number(source.getAttribute('width')) / Number(source.getAttribute('height')) || 1;
    find('[data-figure-title]').textContent = `Figure ${index + 1} of ${figures.length}`;
    find('[data-figure-caption]').textContent = caption?.textContent || source.alt;
    find('[data-figure-original]').href = source.src;
    find('[data-figure-original]').textContent = source.src.endsWith('.svg') ? 'Open SVG ↗' : 'Open original ↗';
    find('[data-figure-counter]').textContent = `${index + 1} / ${figures.length}`;
    find('[data-figure-previous]').disabled = index === 0;
    find('[data-figure-next]').disabled = index === figures.length - 1;
    zoom(1);
    viewport.scrollTo(0, 0);
  }
  figures.forEach((figure, index) => {
    const link = figure.querySelector('.article-figure__canvas a');
    if (!(link instanceof HTMLAnchorElement)) return;
    const badge = document.createElement('span');
    badge.className = 'article-figure__expand';
    badge.setAttribute('aria-hidden', 'true');
    badge.textContent = '↗';
    link.append(badge);
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      returnFocus = link;
      show(index);
      dialog.showModal();
      zoom(1);
    });
  });
  find('[data-figure-close]').addEventListener('click', () => dialog.close());
  find('[data-zoom-in]').addEventListener('click', () => zoom(scale + .5));
  find('[data-zoom-out]').addEventListener('click', () => zoom(scale - .5));
  find('[data-zoom-reset]').addEventListener('click', () => { zoom(1); viewport.scrollTo(0, 0); });
  find('[data-figure-previous]').addEventListener('click', () => { if (active > 0) show(active - 1); });
  find('[data-figure-next]').addEventListener('click', () => { if (active < figures.length - 1) show(active + 1); });
  dialog.addEventListener('keydown', event => {
    if (event.key === '+' || event.key === '=') { event.preventDefault(); zoom(scale + .5); }
    if (event.key === '-') { event.preventDefault(); zoom(scale - .5); }
    if (event.key === '0') { event.preventDefault(); zoom(1); }
  });
  dialog.addEventListener('close', () => returnFocus?.focus({ preventScroll: true }));
  // Touch browsers retain native pinch zoom. Desktop users can pan a magnified
  // SVG by dragging, scrolling, or using the focused canvas's arrow keys.
  let drag;
  viewport.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || scale === 1) return;
    drag = { x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener('pointermove', event => {
    if (drag) viewport.scrollTo(drag.left - event.clientX + drag.x, drag.top - event.clientY + drag.y);
  });
  viewport.addEventListener('pointerup', () => { drag = undefined; });
  viewport.addEventListener('pointercancel', () => { drag = undefined; });
  new ResizeObserver(() => { if (dialog.open) zoom(scale); }).observe(viewport);
}
