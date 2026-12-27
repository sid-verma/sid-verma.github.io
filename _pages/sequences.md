---
title: "Sequences"
permalink: /sequences/
layout: default
author_profile: false
---
<div id="main" role="main">
  <section class="archive lw-sequence-page">
    <header class="sequence-gallery__intro">
      <h1 id="page-title" class="page__title">A few enduring curiosities</h1>
      <p>Some questions stay with me long enough to become a sequence. These essays explore what draws me to a subject: how a theory explains something familiar, where its assumptions break down in a complicated world, and the less obvious questions that emerge along the way.</p>
    </header>
    <nav class="sequence-gallery__index" aria-label="Sequence topics" data-sequence-tabs>
      {% for sequence in site.data.sequences %}<a id="topic-{{ sequence.slug }}" href="#sequence-{{ sequence.slug }}">{{ sequence.title }}</a>{% endfor %}
    </nav>
    <div class="sequence-gallery">
      {% for sequence in site.data.sequences %}{% include sequence-mosaic.html sequence=sequence %}{% endfor %}
    </div>
  </section>
</div>