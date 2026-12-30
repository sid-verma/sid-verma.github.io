const tools = document.querySelector('[data-article-tools]');
if (tools instanceof HTMLElement) {
  const content = tools.querySelector('[data-citation-content]');
  const opener = tools.querySelector('[data-citation-open]');
  const fallback = tools.querySelector('[data-citation-fallback]');
  const status = tools.querySelector('[data-tools-status]');
  if (content && opener instanceof HTMLButtonElement && fallback instanceof HTMLDetailsElement) {
    const dialog = document.createElement('dialog');
    dialog.className = 'article-dialog article-cite-dialog';
    dialog.setAttribute('aria-labelledby', 'cite-dialog-title');
    const heading = document.createElement('h2');
    heading.id = 'cite-dialog-title';
    heading.textContent = 'Cite this essay';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'article-dialog__close';
    close.textContent = '×';
    close.setAttribute('aria-label', 'Close citation');
    dialog.append(close, heading, content);
    document.body.append(dialog);
    fallback.hidden = true;
    opener.hidden = false;
    const dialogStatus = document.createElement('p');
    dialogStatus.className = 'article-tools__status';
    dialogStatus.setAttribute('role', 'status');
    dialog.append(dialogStatus);
    dialog.querySelectorAll('[data-copy-citation]').forEach(button => {
      if (!(button instanceof HTMLButtonElement)) return;
      button.hidden = false;
      button.addEventListener('click', () => {
        const field = dialog.querySelector(button.dataset.copyCitation === 'plain' ? '[data-citation-text]' : '[data-citation-bibtex]');
        if (field instanceof HTMLTextAreaElement) copy(field.value, dialogStatus, field);
      });
    });
    opener.addEventListener('click', () => { dialogStatus.textContent = ''; dialog.showModal(); });
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) { const box = dialog.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close(); } });
    dialog.addEventListener('close', () => opener.focus({ preventScroll: true }));
  }
  const linkButton = tools.querySelector('[data-copy-link]');
  if (linkButton instanceof HTMLButtonElement) {
    linkButton.hidden = false;
    linkButton.addEventListener('click', () => copy(linkButton.dataset.copyLink || '', status));
  }
}

async function copy(text, status, field) {
  try {
    await navigator.clipboard.writeText(text);
    if (status) status.textContent = 'Copied to clipboard.';
  } catch {
    if (field instanceof HTMLTextAreaElement) {
      field.focus();
      field.select();
      if (status) status.textContent = 'Select and copy the highlighted citation.';
    } else if (status) {
      status.textContent = text;
    }
  }
}

// Reveal an anchored reference even when it lives in a closed disclosure.
function revealFragment(hash = location.hash) {
  if (!hash) return;
  let id;
  try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
  const target = document.getElementById(id);
  if (!target) return;
  let parent = target.closest('details');
  while (parent) { parent.open = true; parent = parent.parentElement?.closest('details'); }
  requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
}
window.addEventListener('hashchange', () => revealFragment());
document.addEventListener('click', event => {
  const link = event.target instanceof Element ? event.target.closest('a') : null;
  if (link instanceof HTMLAnchorElement && link.origin === location.origin && link.pathname === location.pathname && link.hash && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) revealFragment(link.hash);
});
revealFragment();

let printClosed = [];
window.addEventListener('beforeprint', () => {
  printClosed = [...document.querySelectorAll('.article-supplements details:not([open])')];
  printClosed.forEach(details => { details.open = true; });
});
window.addEventListener('afterprint', () => { printClosed.forEach(details => { details.open = false; }); printClosed = []; });
