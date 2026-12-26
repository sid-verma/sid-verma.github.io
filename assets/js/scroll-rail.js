/* Progressive enhancement: content and native anchors stay readable without it. */
document.addEventListener('DOMContentLoaded',function(){
  var home=document.querySelector('.lw-home [data-lw-post-list]');
  var article=document.querySelector('.h-entry .page__content');
  if(!home&&!article)return;
  var sequence=article&&article.closest('.sequence-article');
  var wide=window.matchMedia('(min-width:1410px)');
  var scope=home||article;
  var nav=document.createElement('nav');nav.className='scroll-rail';nav.dataset.scrollRail='';nav.setAttribute('aria-label',home?'Browse essays by year':'On this page');
  if(sequence)nav.classList.add('scroll-rail--sequence');
  var toggle=document.createElement('button');toggle.type='button';toggle.className='scroll-rail__toggle';toggle.dataset.railToggle='';toggle.textContent=home?'Years':'On this page';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','scroll-rail-track');
  var track=document.createElement('div');track.className='scroll-rail__track';track.id='scroll-rail-track';
  var marker=document.createElement('span');marker.className='scroll-rail__viewport';marker.setAttribute('aria-hidden','true');track.appendChild(marker);
  nav.append(toggle,track);document.body.appendChild(nav);
  var entries=[],frame=0,positions=[],start=0,end=0;
  var lastActive=-1;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  function setOpen(open){nav.classList.toggle('is-open',open);toggle.setAttribute('aria-expanded',String(open));}
  toggle.addEventListener('click',function(){setOpen(!nav.classList.contains('is-open'));});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){var focused=nav.contains(document.activeElement);setOpen(false);if(focused&&toggle.getClientRects().length)toggle.focus();}});
  document.addEventListener('pointerdown',function(e){if(!nav.contains(e.target))setOpen(false);});
  document.addEventListener('lw:search-open',function(){setOpen(false);});
  function text(heading){var clone=heading.cloneNode(true);clone.querySelectorAll('.header-link,.anchor,.screen-reader-text').forEach(function(e){e.remove();});return clone.textContent.trim().replace(/Permalink\s*$/,'').trim();}
  function add(target,label,level){
    var link=document.createElement('a');link.href='#'+encodeURIComponent(target.id);link.className='scroll-rail__checkpoint';
    if(level===1)link.classList.add('is-article-title');
    if(level>=3)link.classList.add('is-subsection');
    if(level>=4)link.classList.add('is-deeper');
    var dot=document.createElement('span');dot.className='scroll-rail__dot';dot.setAttribute('aria-hidden','true');
    var span=document.createElement('span');span.dataset.railLabel='';span.className='scroll-rail__label';span.textContent=label;
    link.append(dot,span);track.appendChild(link);entries.push({target:target,link:link,label:span});
    link.addEventListener('click',function(e){e.preventDefault();setOpen(false);var header=document.querySelector('.lw-header').getBoundingClientRect().height;var top=target.getBoundingClientRect().top+scrollY-header-20;window.scrollTo({top:Math.max(0,top),behavior:reduce.matches?'instant':'smooth'});history.replaceState(null,'','#'+target.id);target.setAttribute('tabindex','-1');target.focus({preventScroll:true});});
  }
  function build(){
    entries=[];lastActive=-1;track.querySelectorAll('a').forEach(function(e){e.remove();});
    if(home){
      home.querySelectorAll('[data-year-group]:not([hidden])').forEach(function(group){add(group,group.dataset.yearGroup,2);});
    }else{
      var title=document.querySelector('.h-entry h1');if(title){if(!title.id)title.id='article-start';add(title,sequence?text(title):'Introduction',sequence?1:2);}
      article.querySelectorAll(sequence?'h2,h3,h4,h5,h6':'h2,h3').forEach(function(heading,index){if(heading.closest('.toc,.sidebar__right,.lw-sequence-nav'))return;if(!heading.id){var id='section-'+index;while(document.getElementById(id))id+='-heading';heading.id=id;}var label=text(heading);if(label)add(heading,label,Number(heading.tagName[1]));});
    }
    nav.hidden=!entries.length;measure();
  }
  function measure(){
    var rect=scope.getBoundingClientRect();start=Math.max(0,rect.top+scrollY);end=Math.max(start+1,rect.bottom+scrollY);
    positions=entries.map(function(e){return e.target.getBoundingClientRect().top+scrollY;});
    if(sequence){update();return;}
    var available=track.clientHeight||600;
    // Evenly spaced checkpoints read more cleanly than position-proportional
    // labels, which compress clusters when sections sit close together.
    var margin=Math.min(24,Math.max(10,available*0.03));
    var usable=Math.max(0,available-2*margin);
    var step=entries.length>1?usable/(entries.length-1):0;
    var desired=entries.map(function(_,i){return margin+i*step;});
    entries.forEach(function(e,i){e.link.style.top=desired[i]+'px';});update();
  }
  function update(){
    frame=0;if(!entries.length)return;
    var header=document.querySelector('.lw-header').getBoundingClientRect().height;
    var reading=scrollY+header+36,index=0;
    positions.forEach(function(p,i){if(p<=reading)index=i;});
    if(scrollY+innerHeight>=document.documentElement.scrollHeight-3)index=entries.length-1;
    entries.forEach(function(e,i){var distance=Math.abs(i-index);e.link.classList.toggle('is-current',i===index);if(i===index)e.link.setAttribute('aria-current','location');else e.link.removeAttribute('aria-current');e.label.style.setProperty('--rail-opacity',distance===0?'1':distance===1?'.92':distance===2?'.86':distance===3?'.8':'.78');});
    if(sequence&&index!==lastActive&&wide.matches&&!nav.matches(':hover,:focus-within')){
      var activeBox=entries[index].link.getBoundingClientRect(), trackBox=track.getBoundingClientRect();
      if(activeBox.bottom>trackBox.bottom||activeBox.top<trackBox.top)track.scrollTop+=activeBox.top-trackBox.top-track.clientHeight/3;
    }
    lastActive=index;
    var progress=Math.max(0,Math.min(1,(scrollY+header-start)/(end-start)));
    var visible=Math.max(.025,Math.min(1,(innerHeight-header)/(end-start)));
    marker.style.top=(progress*(1-visible)*100)+'%';marker.style.height=(visible*100)+'%';
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(update);}
  window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',measure);
  new ResizeObserver(measure).observe(scope);
  if(home)home.addEventListener('lw:catalog-change',build);
  if(document.fonts)document.fonts.ready.then(measure);
  build();
});
