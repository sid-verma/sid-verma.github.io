const button = document.getElementById('theme-toggle');
const icon = document.getElementById('theme-icon');
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  button?.setAttribute('aria-pressed', String(theme === 'dark'));
  button?.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  if (icon) icon.className = theme === 'dark' ? 'fas fa-moon' : 'fas fa-sun';
}
setTheme(document.documentElement.dataset.theme || 'light');
button?.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(next);
  try { localStorage.setItem('theme', next); } catch {}
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', event => {
  let saved;
  try { saved = localStorage.getItem('theme'); } catch {}
  if (saved !== 'dark' && saved !== 'light') setTheme(event.matches ? 'dark' : 'light');
});
