---
title: "Sequences"
permalink: /sequences/
layout: default
author_profile: false
---
<div id="main" role="main">
  <section class="archive lw-sequence-page">
    <header class="sequence-gallery__intro">
      <h1 id="page-title" class="page__title">These are a few of my favorite things...</h1>
      <p>I keep coming back to questions about what causes an outcome, how we find what we’re looking for, and how we tell whether an AI system is doing what we want. Each sequence is a record of how I got interested in a topic, what I’ve learned along the way, and what I’m still figuring out.</p>
    </header>
    <nav class="sequence-gallery__index" aria-label="Sequence topics" data-sequence-tabs>
      {% for sequence in site.data.sequences %}<a id="topic-{{ sequence.slug }}" href="#sequence-{{ sequence.slug }}">{{ sequence.title }}</a>{% endfor %}
    </nav>
    <div class="sequence-gallery">
      {% for sequence in site.data.sequences %}{% include sequence-mosaic.html sequence=sequence %}{% endfor %}
    </div>
  </section>
</div>