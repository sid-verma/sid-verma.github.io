document.addEventListener('DOMContentLoaded', function () {
  const catalog = document.querySelector('.lw-catalog');
  if (!catalog) return;
  const get = selector => catalog.querySelector(selector);
  const list = get('[data-lw-post-list]');
  const years = get('[data-year-index]');
  const controls = get('[data-catalog-controls]');
  const dropdown = get('[data-tag-select]');
  const sort = get('[data-sort-posts]');
  const chips = get('[data-active-tags]');
  const clear = get('[data-clear-tags]');
  const featured = document.querySelector('[data-featured-post]');
  const density = get('[data-density-toggle]');
  const labels = new Map();
  const topics = new Set();
  for (const option of Array.from(dropdown.options).slice(1)) {
    if (option.hasAttribute('data-sequence-topic')) topics.add(option.value);
    if (labels.has(option.value)) option.remove();
    else labels.set(option.value, option.textContent);
  }
  const placeholder = dropdown.options[0];
  for (const option of Array.from(dropdown.options).slice(1).sort((a,b) => a.textContent.localeCompare(b.textContent))) dropdown.append(option);
  const groups = Array.from(list.children).map(section => ({
    section,
    index: years.querySelector('[data-year="' + section.dataset.yearGroup + '"]'),
    rows: Array.from(section.querySelectorAll('[data-lw-post-row]'), node => ({
      node,
      tags: new Set(node.dataset.tags.split(',')),
      topics: new Set(node.dataset.sequenceTopics.split(','))
    }))
  }));
  let active = new Set();
  let order = 'newest';
  let renderedOrder = order;

  function render() {
    let total = 0;
    const oldest = order === 'oldest';
    const sequenceOnly = active.has('sequence');
    if (renderedOrder !== order) {
      for (const group of oldest ? groups.slice().reverse() : groups) {
        list.append(group.section);
        years.append(group.index);
        for (const row of oldest ? group.rows.slice().reverse() : group.rows) group.section.append(row.node);
      }
      renderedOrder = order;
    }
    for (const group of groups) {
      let count = 0;
      for (const row of group.rows) {
        const matches = Array.from(active).every(tag => {
          if (tag === 'sequence') return Array.from(row.topics).some(Boolean);
          if (sequenceOnly && topics.has(tag)) return row.topics.has(tag);
          return row.tags.has(tag) || row.topics.has(tag);
        });
        row.node.hidden = !matches;
        if (matches) count++;
      }
      total += count;
      group.section.hidden = group.index.hidden = !count;
      group.index.querySelector('.taxonomy__count').textContent = count;
    }
    sort.value = order;
    placeholder.selected = true;
    for (const option of Array.from(dropdown.options).slice(1)) option.disabled = active.has(option.value);
    chips.replaceChildren();
    for (const tag of active) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'lw-tag-chip';
      chip.textContent = labels.get(tag) + ' ×';
      chip.setAttribute('aria-label', 'Remove ' + labels.get(tag) + ' filter');
      chip.addEventListener('click', () => { active.delete(tag); commit(); dropdown.focus(); });
      chips.append(chip);
    }
    clear.hidden = !active.size;
    featured.hidden = !!active.size;
    get('[data-lw-feed-empty]').hidden = !!total;
    get('[data-lw-feed-status]').textContent = total + (total === 1 ? ' post' : ' posts') + ' · ' + (oldest ? 'Least recent first' : 'Most recent first');
    list.dispatchEvent(new Event('lw:catalog-change', {bubbles:true}));
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    order = params.get('sort') === 'oldest' ? 'oldest' : 'newest';
    active = new Set(params.getAll('tag').filter(tag => labels.has(tag)));
    render();
  }

  function commit() {
    const url = new URL(location.href);
    url.searchParams.delete('tag');
    for (const tag of active) url.searchParams.append('tag', tag);
    if (order === 'oldest') url.searchParams.set('sort', order);
    else url.searchParams.delete('sort');
    // A year from the old result set may no longer exist after filtering.
    if (url.hash.startsWith('#year-')) url.hash = '#recent-posts';
    history.pushState(null, '', url);
    render();
  }

  dropdown.addEventListener('change', () => { if (dropdown.value) { active.add(dropdown.value); commit(); } });
  sort.addEventListener('change', () => { order = sort.value; commit(); });
  clear.addEventListener('click', () => { active.clear(); commit(); dropdown.focus(); });
  catalog.addEventListener('click', event => {
    const link = event.target.closest('a[data-tag]');
    if (!link || !labels.has(link.dataset.tag) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!active.has(link.dataset.tag)) { active.add(link.dataset.tag); commit(); }
    dropdown.focus({preventScroll:true});
  });
  window.addEventListener('popstate', restore);
  const home = catalog.closest('.lw-home');
  try { density.checked = localStorage.getItem('feed-density') !== 'expanded'; } catch (_) { density.checked = true; }
  home.classList.toggle('is-compact', density.checked);
  density.addEventListener('change', () => {
    home.classList.toggle('is-compact', density.checked);
    try { localStorage.setItem('feed-density', density.checked ? 'compact' : 'expanded'); } catch (_) {}
  });
  get('[data-density-control]').hidden = false;
  controls.hidden = false;
  restore();
});
