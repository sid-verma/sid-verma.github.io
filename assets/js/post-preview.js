/* One shared, bounded preview; source links remain ordinary navigation. */
document.addEventListener('DOMContentLoaded', function () {
  var rows = document.querySelectorAll('[data-lw-post-row]');
  if (!rows.length) return;
  var panel = document.createElement('aside');
  panel.id = 'lw-post-preview';
  panel.className = 'lw-preview';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Post preview');
  document.body.appendChild(panel);
  var openedAt, active = null, timer = null, dismissed = null;
  function cancelClose() { window.clearTimeout(timer); }
  function close() {
    cancelClose();
    if (active) active.querySelector('[data-preview-toggle]').setAttribute('aria-expanded', 'false');
    panel.hidden = true;
    active = null;
  }
  function position() {
    if (!active) return;
    var r = active.getBoundingClientRect(), gap = 10;
    var width = Math.min(560, window.innerWidth - 24);
    panel.style.width = width + 'px';
    var x = r.right + gap;
    var y = r.top;
    if (x + width > window.innerWidth - 12) x = r.left - width - gap;
    if (x < 12) {
      x = Math.max(12, Math.min(r.left + 48, window.innerWidth - width - 12));
      y = r.bottom + gap;
      if (y + panel.offsetHeight > window.innerHeight - 12 && r.top - panel.offsetHeight > 76) y = r.top - panel.offsetHeight - gap;
    }
    y = Math.max(76, Math.min(y, window.innerHeight - panel.offsetHeight - 12));
    panel.style.left = x + 'px';
    panel.style.top = y + 'px';
  }
  function open(row) {
    cancelClose();
    if (dismissed === row) return;
    if (active !== row) {
      close();
      active = row;
      panel.replaceChildren(row.querySelector('[data-post-preview]').content.cloneNode(true));
      var closeButton = document.createElement('button');
      closeButton.type = 'button'; closeButton.className = 'lw-preview__close';
      closeButton.setAttribute('aria-label', 'Close preview'); closeButton.textContent = '×';
      closeButton.addEventListener('click', function () { var source=active; dismissed=source; close(); source.querySelector('[data-preview-toggle]').focus(); });
      panel.prepend(closeButton);
    }
    openedAt = window.scrollY;
    panel.hidden = false;
    row.querySelector('[data-preview-toggle]').setAttribute('aria-expanded', 'true');
    position();
  }
  function scheduleClose() { cancelClose(); timer = window.setTimeout(close, 220); }
  rows.forEach(function (row) {
    var button = row.querySelector('[data-preview-toggle]');
    if (!button) return;
    button.disabled = false;
    row.addEventListener('pointerenter', function (event) { if (event.pointerType === 'mouse') {dismissed=null; open(row);} });
    row.addEventListener('pointerleave', scheduleClose);
    row.addEventListener('focusin', function (event) {
      if (event.target !== button) dismissed = null;
      open(row);
    });
    row.addEventListener('focusout', function (event) { if (!row.contains(event.relatedTarget) && !panel.contains(event.relatedTarget)) scheduleClose(); });
    button.addEventListener('click', function () { dismissed=null; open(row); });
  });
  panel.addEventListener('pointerenter', cancelClose);
  panel.addEventListener('pointerleave', scheduleClose);
  panel.addEventListener('focusin', cancelClose);
  panel.addEventListener('focusout', function (event) { if (!panel.contains(event.relatedTarget) && !(active && active.contains(event.relatedTarget))) scheduleClose(); });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && active) {var source=active; dismissed=source; var returnFocus=panel.contains(document.activeElement);close();if(returnFocus)source.querySelector('[data-preview-toggle]').focus();} });
  document.addEventListener('pointerdown', function (event) { if (active && !panel.contains(event.target) && !active.contains(event.target)) close(); });
  document.querySelectorAll('[data-filter-tag], [data-density-toggle]').forEach(function (control) {control.addEventListener('click', close);});
  window.addEventListener('resize', close);
  window.addEventListener('scroll', function () {
    if (active && window.scrollY !== openedAt) close();
  }, {passive:true});
});
