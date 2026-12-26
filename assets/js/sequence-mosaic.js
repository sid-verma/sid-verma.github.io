document.addEventListener('DOMContentLoaded', function () {
  var tablist = document.querySelector('[data-sequence-tabs]');
  if (tablist) {
    var tabs = Array.from(tablist.querySelectorAll('a'));
    var panels = tabs.map(function (tab) { return document.getElementById(tab.hash.slice(1)); });
    if (tabs.length && panels.every(Boolean)) {
      function selectTopic(index, updateUrl) {
        tabs.forEach(function (tab, i) {
          var selected = i === index;
          tab.setAttribute('aria-selected', String(selected));
          tab.tabIndex = selected ? 0 : -1;
          panels[i].hidden = !selected;
        });
        if (updateUrl && location.hash !== tabs[index].hash) history.replaceState(history.state, '', tabs[index].hash);
      }
      function syncTopic() {
        selectTopic(Math.max(0, tabs.findIndex(function (tab) { return tab.hash === location.hash; })), false);
      }
      tablist.setAttribute('role', 'tablist');
      tabs.forEach(function (tab, i) {
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-controls', panels[i].id);
        panels[i].setAttribute('role', 'tabpanel');
        panels[i].setAttribute('aria-labelledby', tab.id);
        tab.addEventListener('click', function (event) {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          selectTopic(i, true);
        });
        tab.addEventListener('keydown', function (event) {
          var next;
          if (event.key === 'ArrowRight') next = (i + 1) % tabs.length;
          else if (event.key === 'ArrowLeft') next = (i + tabs.length - 1) % tabs.length;
          else if (event.key === 'Home') next = 0;
          else if (event.key === 'End') next = tabs.length - 1;
          else if (event.key === ' ') next = i;
          else return;
          event.preventDefault();
          selectTopic(next, true);
          tabs[next].focus();
        });
      });
      syncTopic();
      window.addEventListener('hashchange', syncTopic);
    }
  }

  var artCache = new Map();
  function decodeArt(url) {
    if (!artCache.has(url)) {
      var preload = new Image();
      preload.src = url;
      artCache.set(url, preload.decode().catch(function (error) {
        artCache.delete(url);
        throw error;
      }));
    }
    return artCache.get(url);
  }

  document.querySelectorAll('[data-mosaic]').forEach(function (panel) {
    var tiles=Array.from(panel.querySelectorAll('[data-mosaic-tile]'));
    var artwork = panel.querySelector('[data-mosaic-art]');
    var defaultArt = artwork.getAttribute('src');
    var incoming = document.createElement('img');
    incoming.className = artwork.className;
    incoming.alt = '';
    incoming.dataset.mosaicIncoming = '';
    panel.append(incoming);
    var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var timer, revision = 0, fading = false, ready;
    async function fade() {
      if (fading || !ready || ready.revision !== revision) return;
      var destination = ready;
      ready = null;
      if (destination.url === artwork.getAttribute('src')) return;
      fading = true;
      var animation;
      try {
        incoming.src = destination.url;
        await incoming.decode();
        if (destination.revision !== revision) return;
        if (!motion.matches) {
          // Old frame stays opaque below the incoming layer so the dissolve never dims through the background.
          animation = incoming.animate([{opacity:0}, {opacity:1}], {duration:180, easing:'ease-out', fill:'forwards'});
          await animation.finished;
        }
        artwork.src = destination.url;
        await artwork.decode();
      } catch (_) { /* A failed decode must not block the next tile. */ }
      finally { if (animation) animation.cancel(); fading = false; fade(); }
    }
    function requestArt(url) {
      var request = ++revision;
      decodeArt(url).then(function () {
        if (request !== revision) return;
        ready = {url:url, revision:request};
        fade();
      }).catch(function () { /* Keep the current canvas if a preview fails. */ });
    }
    function activate(index) {
      window.clearTimeout(timer);
      panel.dataset.active=String(index);
      tiles.forEach(function(tile,i){tile.classList.toggle('is-active',i===index);});
      requestArt(tiles[index].dataset.artSrc);
    }
    function reset() {
      window.clearTimeout(timer);delete panel.dataset.active;
      tiles.forEach(function(tile){tile.classList.remove('is-active');});
      requestArt(defaultArt);
    }
    tiles.forEach(function(tile,index){
      tile.addEventListener('pointerenter',function(event){if(event.pointerType==='mouse')activate(index);});
      tile.addEventListener('focus',function(){activate(index);});
      // Touch keeps the normal link action; its pressed state still previews art.
      tile.addEventListener('pointerdown',function(event){if(event.pointerType!=='mouse')activate(index);});
    });
    panel.addEventListener('pointerleave',function(){timer=window.setTimeout(reset,50);});
    panel.addEventListener('focusout',function(event){if(!panel.contains(event.relatedTarget))reset();});
    document.addEventListener('keydown',function(event){if(event.key==='Escape')reset();});
    panel.addEventListener('keydown',function(event){
      if(event.key==='Escape')return;
      var index=tiles.indexOf(document.activeElement),delta={ArrowRight:1,ArrowLeft:-1,ArrowDown:3,ArrowUp:-3}[event.key];
      if(index>=0&&delta!==undefined){event.preventDefault();tiles[(index+delta+9)%9].focus();}
    });

  });
});
