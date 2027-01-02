/* Native fragment links give readers anchor URLs and Back/Forward navigation. */
document.addEventListener('DOMContentLoaded', function () {
  const home = document.querySelector('.lw-home [data-lw-post-list]');
  const article = document.querySelector('.h-entry .page__content');
  const header = document.querySelector('.lw-header');
  if ((!home && !article) || !header) return;

  const progress = document.getElementById('reading-progress');
  const railSlot = article?.closest('.h-entry').querySelector('[data-article-rail-slot]');
  const minimal = railSlot?.hasAttribute('data-minimal-rail');
  const desktop = window.matchMedia(railSlot ? '(min-width: 1100px)' : '(min-width: 1410px)');
  const title = article && article.closest('.h-entry').querySelector('h1');
  const content = home || article;
  const nav = document.createElement('nav');
  nav.className = 'scroll-rail';
  if (minimal) nav.classList.add('scroll-rail--minimal');
  nav.dataset.scrollRail = '';
  nav.setAttribute('aria-label', home ? 'Browse essays by year' : 'On this page');
  if (article && article.closest('.sequence-article')) nav.classList.add('scroll-rail--sequence');

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'scroll-rail__toggle';
  toggle.dataset.railToggle = '';
  toggle.textContent = home ? 'Years' : 'Contents';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'scroll-rail-track');

  const panel = document.createElement('div');
  panel.id = 'scroll-rail-track';
  panel.className = 'scroll-rail__panel';
  const label = document.createElement('p');
  label.className = 'scroll-rail__title';
  label.textContent = home ? 'Posts by year' : 'On this page';
  const track = document.createElement('div');
  track.className = 'scroll-rail__track';
  panel.append(label, track);
  const viewport = document.createElement('div');
  if (minimal) {
    viewport.className = 'scroll-rail__viewport';
    viewport.setAttribute('aria-hidden', 'true');
    track.append(viewport);
    const readtime = railSlot.querySelector('.article-rail__readtime')?.cloneNode(true);
    if (readtime) {
      readtime.className = 'scroll-rail__readtime';
      panel.insertBefore(readtime, track);
    }
  }
  nav.append(toggle, panel);
  (railSlot || document.body).appendChild(nav);

  let entries = [];
  let current = -1;
  let frame = 0;
  let positions = [];
  let headerHeight = 0;
  let contentStart = 0;
  let contentEnd = 0;
  let readingLength = 0;

  function setOpen(open, restoreFocus) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (open) (entries[current]?.link || entries[0]?.link)?.focus();
    else if (restoreFocus) toggle.focus();
  }

  toggle.addEventListener('click', function () {
    setOpen(toggle.getAttribute('aria-expanded') !== 'true');
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      event.preventDefault();
      setOpen(false, nav.contains(document.activeElement));
    }
  });
  document.addEventListener('pointerdown', function (event) {
    if (!nav.contains(event.target)) setOpen(false);
  });
  document.addEventListener('focusin', function (event) {
    if (!nav.contains(event.target)) setOpen(false);
  });
  document.addEventListener('lw:search-open', function () { setOpen(false); });
  desktop.addEventListener('change', function () { setOpen(false); });

  function add(target, text, level) {
    const link = document.createElement('a');
    link.href = '#' + encodeURIComponent(target.id);
    link.className = 'scroll-rail__checkpoint';
    if (level >= 3) link.classList.add('is-subsection');
    if (level >= 4) link.classList.add('is-deeper');

    const caption = document.createElement('span');
    caption.className = 'scroll-rail__label';
    caption.dataset.railLabel = '';
    caption.textContent = text;
    link.appendChild(caption);
    track.appendChild(link);
    entries.push({ target, link });

    link.addEventListener('click', function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      target.setAttribute('tabindex', '-1');
      setOpen(false);
    });
  }

  function build() {
    entries = [];
    current = -1;
    track.replaceChildren();
    if (minimal) track.append(viewport);
    if (home) {
      home.querySelectorAll('[data-year-group]:not([hidden])').forEach(function (group) {
        add(group, group.dataset.yearGroup, 2);
      });
    } else {
      if (title) {
        if (!title.id) title.id = 'article-start';
        add(title, 'Introduction', 1);
      }
      article.querySelectorAll('h2, h3, h4, h5, h6').forEach(function (heading, index) {
        if (heading.closest('.toc, .sidebar__right, .lw-sequence-nav')) return;
        if (!heading.id) {
          let id = 'section-' + index;
          while (document.getElementById(id)) id += '-heading';
          heading.id = id;
        }
        const copy = heading.cloneNode(true);
        copy.querySelectorAll('.header-link, .anchor, .screen-reader-text').forEach(function (node) { node.remove(); });
        const text = copy.textContent.trim();
        if (text) add(heading, text, Number(heading.tagName[1]));
      });
    }
    nav.hidden = entries.length === 0;
    measure();
  }

  function measure() {
    const bounds = content.getBoundingClientRect();
    headerHeight = header.offsetHeight;
    contentStart = minimal && title ? title.getBoundingClientRect().top + scrollY : bounds.top + scrollY;
    contentEnd = bounds.bottom + scrollY;
    readingLength = Math.max(0, contentEnd - contentStart - (innerHeight - headerHeight));
    positions = entries.map(function (entry) {
      const rect = entry.target.getBoundingClientRect();
      return rect.height > 0 ? rect.top + scrollY : Infinity;
    });
    if (minimal) {
      const length = Math.max(1, contentEnd - contentStart);
      entries.forEach(function (entry, index) {
        const start = Math.max(contentStart, Math.min(contentEnd, positions[index]));
        // Collapsed disclosure headings occupy no space until opened.
        const end = positions.slice(index + 1).find(Number.isFinite) ?? contentEnd;
        const hidden = !Number.isFinite(positions[index]);
        entry.link.hidden = hidden;
        entry.link.style.setProperty('--rail-section-size', String(hidden ? 0 : Math.max(0, end - start) / length));
      });
    }
    schedule();
  }

  function update() {
    frame = 0;
    const y = scrollY;
    const reading = y + headerHeight + 32;
    if (minimal) {
      const length = Math.max(1, contentEnd - contentStart);
      const start = Math.min(1, Math.max(0, (y + headerHeight - contentStart) / length));
      const end = Math.min(1, Math.max(start, (y + innerHeight - contentStart) / length));
      viewport.style.top = (start * 100) + '%';
      viewport.style.height = ((end - start) * 100) + '%';
    }
    let next = 0;
    positions.forEach(function (position, index) {
      if (Number.isFinite(position) && position <= reading) next = index;
    });
    if (entries.length && y + innerHeight >= document.documentElement.scrollHeight - 2) {
      positions.forEach(function (position, index) { if (Number.isFinite(position)) next = index; });
    }

    if (entries.length && current !== next) {
      if (current >= 0) entries[current].link.removeAttribute('aria-current');
      const link = entries[next].link;
      link.setAttribute('aria-current', 'location');
      current = next;
      if (!minimal && desktop.matches && !nav.matches(':hover, :focus-within')) {
        const item = link.getBoundingClientRect();
        const list = track.getBoundingClientRect();
        if (item.bottom > list.bottom) track.scrollTop += item.bottom - list.bottom;
        else if (item.top < list.top) track.scrollTop += item.top - list.top;
      }
    }

    if (progress) {
      const ratio = readingLength ? (y + headerHeight - contentStart) / readingLength : Number(y + innerHeight >= contentEnd);
      progress.style.transform = 'scaleX(' + Math.min(1, Math.max(0, ratio)) + ')';
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', measure);
  if (minimal) article.addEventListener('toggle', measure, true);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(content.closest('.lw-shell') || content);
  }
  if (home) home.addEventListener('lw:catalog-change', build);
  if (document.fonts) document.fonts.ready.then(measure);
  build();
});
