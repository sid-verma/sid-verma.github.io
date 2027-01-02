<script lang="ts">
  import { onMount } from 'svelte';
  let { title }: { title: string } = $props();
  let span: HTMLSpanElement;
  onMount(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#%&';
    span.style.display = 'inline-block';
    span.style.minWidth = `${span.getBoundingClientRect().width}px`;
    let generation = 0;
    function scramble() {
      if (reduced.matches) { span.textContent = title; return; }
      const current = ++generation;
      const start = performance.now();
      function tick(now: number) {
        if (current !== generation) return;
        const progress = Math.min(1, (now - start) / 1300);
        const resolved = Math.floor(progress * title.length);
        span.textContent = [...title].map((character, index) => character === ' ' || index < resolved
          ? character : glyphs[Math.floor(Math.random() * glyphs.length)]).join('');
        if (progress < 1) requestAnimationFrame(tick);
        else span.textContent = title;
      }
      requestAnimationFrame(tick);
    }
    scramble();
    span.addEventListener('pointerenter', scramble);
    return () => { generation++; span.removeEventListener('pointerenter', scramble); };
  });
</script>

<span bind:this={span} aria-hidden="true">{title}</span>
