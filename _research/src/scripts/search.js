const input = document.getElementById('search');
const results = document.getElementById('results');
const statusMessage = document.querySelector('[data-search-status]');
let entries;
let loading;
window.idx = {};

function render() {
  if (!input || !results || !statusMessage || !entries) return;
  const query = input.value.trim().toLowerCase();
  results.replaceChildren();
  if (!query) {
    results.hidden = true;
    statusMessage.textContent = 'Search titles, topics, and article excerpts.';
    return;
  }
  const words = query.split(/\s+/);
  const hits = entries.filter(entry => {
    const text = `${entry.title} ${entry.tags.join(' ')} ${entry.excerpt}`.toLowerCase();
    return words.every(word => text.includes(word));
  });
  for (const entry of hits) {
    const item = document.createElement('div');
    item.className = 'list__item';
    const heading = document.createElement('h2');
    heading.className = 'archive__item-title';
    const link = document.createElement('a');
    link.href = entry.path;
    link.textContent = entry.title;
    heading.append(link);
    const excerpt = document.createElement('p');
    excerpt.className = 'archive__item-excerpt';
    excerpt.textContent = entry.excerpt.slice(0, 180);
    item.append(heading, excerpt);
    results.append(item);
  }
  results.hidden = false;
  statusMessage.textContent = hits.length ? `${hits.length} ${hits.length === 1 ? 'result' : 'results'}` : 'No results. Try another word or a broader topic.';
}

async function load() {
  if (entries) return render();
  if (loading) return loading;
  statusMessage.textContent = 'Loading search…';
  loading = fetch('/assets/search.json').then(response => {
    if (!response.ok) throw new Error('Search unavailable');
    return response.json();
  }).then(data => { entries = data; render(); }).catch(() => {
    statusMessage.textContent = 'Search is unavailable. Please try again.';
    loading = null;
  });
  return loading;
}
document.addEventListener('lw:search-open', () => { void load(); });
input?.addEventListener('input', () => { void load(); });
input?.closest('form')?.addEventListener('submit', event => event.preventDefault());
