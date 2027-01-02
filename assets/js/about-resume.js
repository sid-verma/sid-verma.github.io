(() => {
  const root = document.querySelector('[data-about-resume]');
  const masthead = document.querySelector('.lw-header');
  if (!root || !masthead) return;
  root.querySelectorAll('[data-sports-tooltip]').forEach(wrapper => {
    const trigger = wrapper.querySelector('button');
    const bubble = wrapper.querySelector('[role="tooltip"]');
    let closeTimer;
    wrapper.dataset.tooltipReady = '';
    function positionBubble() {
      const anchor = trigger.getBoundingClientRect();
      const size = bubble.getBoundingClientRect();
      const bannerBottom = root.querySelector('[data-about-banner]').getBoundingClientRect().bottom;
      const above = anchor.top - size.height - 10;
      const top = above >= Math.max(16, bannerBottom + 8) ? above : anchor.bottom + 10;
      bubble.style.left = `${Math.max(16, Math.min(anchor.left + anchor.width / 2 - size.width / 2, innerWidth - size.width - 16))}px`;
      bubble.style.top = `${Math.max(8, Math.min(top, innerHeight - size.height - 8))}px`;
    }
    function close() {
      clearTimeout(closeTimer);
      wrapper.removeAttribute('data-open');
      trigger.setAttribute('aria-expanded', 'false');
    }
    function open() {
      clearTimeout(closeTimer);
      positionBubble();
      wrapper.setAttribute('data-open', '');
      trigger.setAttribute('aria-expanded', 'true');
    }
    wrapper.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') open(); });
    wrapper.addEventListener('pointerleave', () => { closeTimer = setTimeout(close, 160); });
    trigger.addEventListener('focus', () => { if (trigger.matches(':focus-visible')) open(); });
    trigger.addEventListener('blur', close);
    trigger.addEventListener('click', () => wrapper.hasAttribute('data-open') ? close() : open());
    document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
    document.addEventListener('pointerdown', event => { if (!wrapper.contains(event.target)) close(); });
    addEventListener('resize', () => { if (wrapper.hasAttribute('data-open')) positionBubble(); });
    addEventListener('scroll', () => { if (wrapper.hasAttribute('data-open')) positionBubble(); }, { capture: true, passive: true });
  });
  const artCards = [...root.querySelectorAll('[data-resume-art]')].map(art => art.parentElement);
  let artObserver;
  function observeArt() {
    if (!('IntersectionObserver' in window)) return;
    artObserver?.disconnect();
    // Activate tiles near the reading area, not as soon as they enter at the fold.
    const top = Math.round(innerHeight * .28);
    const bottom = Math.round(innerHeight * .36);
    artObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.target.toggleAttribute('data-art-current', entry.isIntersecting));
    }, {rootMargin: `-${top}px 0px -${bottom}px 0px`});
    artCards.forEach(card => artObserver.observe(card));
  }
  observeArt();
  addEventListener('resize', observeArt);
  const links = [...root.querySelectorAll('[data-about-nav] a')];
  const chapters = links.map(link => root.querySelector(link.hash));
  const headings = chapters.map(chapter => chapter.querySelector('h2, [data-about-intro]'));
  const bodies = chapters.map(chapter => chapter.querySelector('[data-about-body]'));
  const banner = root.querySelector('[data-about-banner]');
  const headline = banner.querySelector('h1');
  const headlines = new Map([...banner.querySelectorAll('[data-about-headline]')].map(node=>[node.dataset.aboutHeadline,node]));
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 380px)');
  const pinned = matchMedia('(min-height: 380px)');
  let anchor = -1;
  let frame = 0;
  let selectedHeadline = 'intro';

  let typing = 0;
  let typingSentence;
  let bypassEntry = -1;

  function paintSentence(sentence, text) {
    const target = sentence.querySelector('[data-about-typed]');
    if (!target) return;
    const cursor = text.includes('▌');
    const words = text.replace('▌', '');
    const fragment = document.createDocumentFragment();
    if (sentence.dataset.aboutHeadline === 'intro') {
      fragment.append(words.slice(0, 8));
      const name = words.slice(8);
      if (name) {
        const link = document.createElement('a');
        link.className = 'about-resume__sid';
        link.href = 'https://www.linkedin.com/in/sidv1993/';
        for (const [className, value] of [['name-start', name.slice(0, 3)], ['name-end', name.slice(3)]]) {
          const span = document.createElement('span');
          span.className = `about-resume__${className}`;
          span.textContent = value;
          link.append(span);
        }
        fragment.append(link);
      }
    } else {
      const parts = words.match(/^(I'm (?:an?(?: |$))?)(.*)$/);
      fragment.append(parts ? parts[1] : words);
      const strong = document.createElement('strong');
      strong.textContent = parts ? parts[2] : '';
      fragment.append(strong);
    }
    if (cursor) {
      const caret = document.createElement('span');
      caret.className = 'about-resume__cursor';
      caret.setAttribute('aria-hidden', 'true');
      caret.textContent = '▌';
      fragment.append(caret);
    }
    target.replaceChildren(fragment);
  }

  function stopTyping() {
    cancelAnimationFrame(typing);
    typing = 0;
    if (typingSentence) {
      paintSentence(typingSentence, typingSentence.dataset.aboutPhrase);
      typingSentence = null;
    }
  }

  function typeSentence(sentence) {
    if (!sentence.querySelector('[data-about-typed]')) return;
    const phrase = sentence.dataset.aboutPhrase;
    if (!root.aboutTypewriter) return;
    const draw = root.aboutTypewriter({prefix: '', phrases: [phrase]});
    const line = time => draw(time).trim();
    // The library starts with a completed first frame. Find the next typing
    // pass and play it once per chapter, preserving its pauses and corrections.
    let start = 0;
    while (start < 30 && line(start).replace('▌', '').trim()) start += .05;
    let end = start + .05;
    while (end < start + 30 && line(end).replace('▌', '').trim() !== phrase) end += .05;
    typingSentence = sentence;
    const began = performance.now();
    function tick(now) {
      const time = Math.min(end, start + 2 * (now - began) / 1000);
      paintSentence(sentence, line(time));
      if (time < end) typing = requestAnimationFrame(tick);
      else { paintSentence(sentence, phrase); typingSentence = null; typing = 0; }
    }
    typing = requestAnimationFrame(tick);
  }

  function showHeadline(key, animate = false) {
    const next = headlines.get(key);
    headlines.get(selectedHeadline).hidden = true;
    stopTyping();
    next.hidden = false;
    selectedHeadline = key;
    headline.setAttribute('aria-label', next.dataset.aboutPhrase || next.textContent);
    if (animate) typeSentence(next);
  }

  function updateHeadline(key, animate) {
    if (!headlines.has(key) || (animate && banner.contains(document.activeElement))) return;
    if (key === selectedHeadline) {
      if (!animate) stopTyping();
      return;
    }
    // Hide the old sentence and start typing the new one in the same frame.
    showHeadline(key, animate);
  }

  function current(index, animate = false) {
    links.forEach((link, i) => {
      chapters[i].toggleAttribute('data-about-active', i === index);
      if (i === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    updateHeadline(motion.matches ? chapters[index].id : 'intro', animate);
  }

  const progress = value => Math.max(0, Math.min(1, value));
  function fade(rects, index, line) {
    if (!motion.matches) return;
    if (index !== bypassEntry) bypassEntry = -1;
    const entry = index === 0 || bypassEntry === index ? 1 : progress((line - rects[index].top) / 96);
    const exit = index === rects.length - 1 ? 1 : progress((rects[index + 1].top - line) / 96);
    // Both sides of the handoff meet at low opacity. Only the active chapter
    // paints, and it never becomes entirely invisible at a stopped scroll.
    const handoff = Math.min(entry, exit);
    const eased = handoff * handoff * (3 - 2 * handoff);
    bodies[index].style.setProperty('--about-fade', (.24 + .76 * eased).toFixed(3));
  }
  function clearFades() { bodies.forEach(body => body.style.removeProperty('--about-fade')); }

  function readPosition() {
    frame = 0;
    if (anchor !== -1) return;
    const mastheadBottom = masthead.getBoundingClientRect().bottom;
    const readingLine = (pinned.matches ? mastheadBottom + banner.offsetHeight : mastheadBottom) + 28;
    const rects = chapters.map(chapter => chapter.getBoundingClientRect());
    let index = 0;
    rects.forEach((rect, i) => {
      if (rect.top <= readingLine) index = i;
    });
    if (Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 1) index = headings.length - 1;
    fade(rects, index, readingLine);
    current(index, motion.matches && scrollY > 0);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(readPosition);
  }

  function measure() {
    const mastheadHeight = masthead.getBoundingClientRect().height;
    const bannerHeight = pinned.matches ? banner.offsetHeight : 0;
    document.documentElement.style.setProperty('--about-masthead-height', `${mastheadHeight}px`);
    document.documentElement.style.setProperty('--about-banner-height', `${bannerHeight}px`);
    const readingHeight = Math.max(0, innerHeight - mastheadHeight - bannerHeight);
    root.style.setProperty('--about-reading-height', `${readingHeight}px`);
    root.style.setProperty('--about-handoff-overlap', `${Math.max(0, readingHeight - 170)}px`);
    chapters.forEach((chapter,i)=>chapter.toggleAttribute('data-about-pin',motion.matches && bodies[i].offsetHeight > readingHeight - 32));
  }
  function align(index, focus = false) {
    bypassEntry = index;
    clearFades();
    measure();
    chapters[index].scrollIntoView({block:'start', behavior:'instant'});
    if (focus) headings[index].focus({preventScroll:true});
  }
  function fromHash(focus = false) {
    anchor = links.findIndex(link => link.hash === location.hash);
    if (anchor < 0) { schedule(); return; }
    current(anchor);
    align(anchor, focus);
  }
  function releaseAnchor() {
    anchor = -1;
    schedule();
  }

  links.forEach((link, index) => link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link.hash !== location.hash) history.pushState(null, '', link.hash);
    anchor = index;
    current(index);
    align(index, true);
  }));
  addEventListener('hashchange', () => fromHash(true));
  addEventListener('scroll', schedule, {passive:true});
  banner.addEventListener('focusout', schedule);
  addEventListener('wheel', releaseAnchor, {passive:true});
  addEventListener('touchmove', releaseAnchor, {passive:true});
  addEventListener('keydown', event => {
    if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key) &&
        !event.target.closest?.('input, textarea, select, button, summary, [contenteditable]')) releaseAnchor();
  });
  addEventListener('resize', () => {
    if (anchor !== -1) align(anchor);
    else { measure(); schedule(); }
  });
  motion.addEventListener('change', () => {
    stopTyping();
    root.toggleAttribute('data-about-motion', motion.matches);
    clearFades();
    if (anchor !== -1) { current(anchor); align(anchor); }
    else { measure(); schedule(); }
  });
  root.toggleAttribute('data-about-motion',motion.matches);
  current(0);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(measure);
    [masthead, banner, ...chapters].forEach(element=>observer.observe(element));
  }
  measure();
  fromHash();
})();
