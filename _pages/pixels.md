---
title: "Pixels"
permalink: /pixels/
nav_section: /random-deviations/
layout: default
classes: viewport-footer pixels-page
reading_navigation: false
author_profile: false
---
{%- assign photos = site.data.pixels -%}
{%- assign placeholders = photos | where: "placeholder", true -%}
<main id="main" class="pixels" aria-labelledby="pixels-title">
  <header class="pixels__intro">
    <p class="pixels__kicker">Photographed by Sid</p>
    <h1 id="pixels-title" class="pixels__title">Pixels</h1>
    <nav class="pixels__views" aria-label="Gallery view" data-pixels-views hidden>
      <span aria-hidden="true">View</span>
      <button type="button" data-view="carousel" aria-pressed="true">Carousel</button>
      <button type="button" data-view="grid" aria-pressed="false">Grid</button>
      <button type="button" data-view="list" aria-pressed="false">List</button>
      <button type="button" data-view="fullscreen" aria-haspopup="dialog">Fullscreen</button>
    </nav>
    {%- if placeholders.size > 0 %}
    <p class="pixels__draft">Placeholder frames. Photographs to come.</p>
    {%- endif %}
  </header>

  <ol class="pixels__frames" data-pixels-frames aria-label="Photographs">
    {%- for photo in photos %}
    {%- capture caption -%}{{ photo.title }}{% if photo.place %}, {{ photo.place }}{% endif %}{% if photo.year %}, {{ photo.year }}{% endif %}{%- endcapture %}
    <li class="pixels__frame" style="--i: {{ forloop.index0 }}">
      <figure>
        {%- comment -%} The span keeps the theme's a > img lightbox from binding; the gallery has its own viewer. {%- endcomment %}
        <a class="pixels__open" href="{{ photo.src | relative_url }}" data-index="{{ forloop.index0 }}"><span class="pixels__image"><img src="{{ photo.src | relative_url }}" width="{{ photo.width }}" height="{{ photo.height }}" alt="{{ photo.alt | escape }}" loading="{% if forloop.index <= 3 %}eager{% else %}lazy{% endif %}" decoding="async"></span></a>
        <figcaption>
          <span class="pixels__caption">{{ caption | strip }}</span>
          {%- if photo.description %}
          <span class="pixels__description">{{ photo.description }}</span>
          {%- endif %}
        </figcaption>
      </figure>
    </li>
    {%- endfor %}
  </ol>

  <div class="pixels__arrows" data-pixels-arrows hidden>
    <button type="button" data-step="-1" aria-label="Previous photograph"><svg viewBox="0 0 20 40" aria-hidden="true"><path d="M18 2 2 20l16 18"/></svg></button>
    <button type="button" data-step="1" aria-label="Next photograph"><svg viewBox="0 0 20 40" aria-hidden="true"><path d="m2 2 16 18L2 38"/></svg></button>
  </div>

  <dialog class="pixels-viewer" aria-label="Photograph viewer" tabindex="-1" data-pixels-viewer>
    <div class="pixels-viewer__bar">
      <span class="pixels-viewer__count" aria-live="polite"></span>
      <button type="button" class="pixels-viewer__close" data-viewer-close>Close</button>
    </div>
    <div class="pixels-viewer__stage">
      <button type="button" class="pixels-viewer__arrow" data-viewer-step="-1" aria-label="Previous photograph"><svg viewBox="0 0 20 40" aria-hidden="true"><path d="M18 2 2 20l16 18"/></svg></button>
      <img alt="">
      <button type="button" class="pixels-viewer__arrow" data-viewer-step="1" aria-label="Next photograph"><svg viewBox="0 0 20 40" aria-hidden="true"><path d="m2 2 16 18L2 38"/></svg></button>
    </div>
    <p class="pixels-viewer__text"><span class="pixels-viewer__caption"></span><span class="pixels-viewer__description"></span></p>
  </dialog>
</main>
<script src="{{ '/assets/js/pixels.js' | relative_url }}" defer></script>
