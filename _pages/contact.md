---
title: "Contact"
permalink: /contact/
layout: default
classes: [contact-page, viewport-footer]
reading_navigation: false
author_profile: false
---

<main id="main" class="contact-main">
  <section class="contact-postcard" aria-labelledby="contact-title">
    <header class="contact-postcard__intro">
      <h1 id="contact-title" aria-label="Let’s talk ML, ideas, or over coffee">Let’s talk
        <span class="contact-dial" aria-hidden="true">
          <span class="contact-dial__window"><span class="contact-dial__strip" data-contact-strip><span>ML</span><span>Ideas</span><span>over Coffee ☕</span><span>ML</span></span></span>
          <span class="contact-dial__static">ML ~ Ideas ~ over Coffee ☕</span>
        </span>
      </h1>
      <p>Want to talk about an essay, compare notes on ML, or tell me what you’re working on? I’d like to hear from you.</p>
    </header>
    <section class="contact-postcard__booking" aria-labelledby="booking-title">
      <div class="contact-postcard__booking-inner">
        <h2 id="booking-title">Schedule time with Sid</h2>
        <div class="contact-postcard__booking-actions">
          <span class="contact-postcard__stamp" aria-hidden="true"><strong>30</strong><span>MIN</span></span>
          <a class="contact-postcard__book" href="https://app.cal.com/siddharth-verma-h0gllg/30m">Book a 30-minute chat <span aria-hidden="true">↗</span></a>
        </div>
      </div>
    </section>
    <nav class="contact-postcard__socials" aria-label="Social profiles">
      <a href="https://www.linkedin.com/in/sidv1993/" aria-label="LinkedIn" title="LinkedIn"><i class="fab fa-linkedin" aria-hidden="true"></i></a>
      <a href="https://github.com/sid-verma" aria-label="GitHub" title="GitHub"><i class="fab fa-github" aria-hidden="true"></i></a>
    </nav>
  </section>
</main>

<script>
  (function (C, A, L) { let p = function (a, ar) { a.q.push(ar); }; let d = C.document; C.Cal = C.Cal || function () { let cal = C.Cal; let ar = arguments; if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement("script")).src = A; cal.loaded = true; } if (ar[0] === L) { const api = function () { p(api, arguments); }; const namespace = ar[1]; api.q = api.q || []; if(typeof namespace === "string"){cal.ns[namespace] = cal.ns[namespace] || api;p(cal.ns[namespace], ar);p(cal, ["initNamespace", namespace]);} else p(cal, ar); return;} p(cal, ar); }; })(window, "https://app.cal.com/embed/embed.js", "init");
  Cal("init", "30m", {origin:"https://app.cal.com"});
  Cal.config = Cal.config || {};
  Cal.config.forwardQueryParams = true;
  Cal.ns["30m"]("ui", {hideEventTypeDetails:false, layout:"month_view"});
  document.querySelector(".contact-postcard__book").addEventListener("click", function (event) {
    const booking = Cal.ns["30m"];
    if (!booking.instance || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    booking("modal", {
      calLink: new URL(this.href).pathname.slice(1),
      config: {layout:"month_view", useSlotsViewOnSmallScreen:"true"}
    });
    event.preventDefault();
  });
</script>