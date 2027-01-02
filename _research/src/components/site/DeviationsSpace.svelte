<script lang="ts">
  import { onMount } from 'svelte';

  let { interactive = false }: { interactive?: boolean } = $props();
  let canvas: HTMLCanvasElement;

  onMount(() => {
    const context = canvas.getContext('2d');
    if (!context) { canvas.style.display = 'none'; return; }
    const source = document.createElement('canvas');
    source.width = 200;
    source.height = 100;
    const sourceContext = source.getContext('2d', { willReadFrequently: true });
    const layer = document.createElement('canvas');
    const layerContext = layer.getContext('2d');
    if (!sourceContext || !layerContext) { canvas.style.display = 'none'; return; }

    // Six strips hold 180 frames from a twelve-second excerpt of the supplied recording.
    const sheets = Array.from({ length: 6 }, (_, index) => {
      const image = new Image();
      image.src = `/assets/images/deviations/ascii-space/sheet-${index}.webp`;
      image.onload = () => { cachedFrame = -1; };
      return image;
    });
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = { x: 0, y: 0, active: false };
    const stars = Array.from({ length: 85 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, size: 1 }));
    const glyphs = ' ·•:+*#%@';
    let width = 0, height = 0, cachedFrame = -1, animation = 0, previous = 0;

    function resetStar(star: typeof stars[number], atTop = false) {
      star.x = Math.random() * width;
      star.y = atTop ? -5 : Math.random() * height;
      star.vx = (Math.random() - .5) * .7;
      star.vy = .35 + Math.random() * .9;
      star.size = Math.random() < .2 ? 2 : 1;
    }
    function resize() {
      const box = canvas.getBoundingClientRect();
      width = box.width;
      height = box.height;
      const scale = Math.min(devicePixelRatio || 1, 2);
      canvas.width = layer.width = Math.round(width * scale);
      canvas.height = layer.height = Math.round(height * scale);
      context!.setTransform(scale, 0, 0, scale, 0, 0);
      layerContext!.setTransform(scale, 0, 0, scale, 0, 0);
      stars.forEach(star => resetStar(star));
      cachedFrame = -1;
    }
    function renderFrame(index: number) {
      const sheet = sheets[Math.floor(index / 30)];
      if (!sheet.complete || !sheet.naturalWidth) return;
      sourceContext!.drawImage(sheet, 0, (index % 30) * 100, 200, 100, 0, 0, 200, 100);
      const pixels = sourceContext!.getImageData(0, 0, 200, 100).data;
      layerContext!.fillStyle = '#040817';
      layerContext!.fillRect(0, 0, width, height);
      const cellWidth = width / 200, cellHeight = height / 100;
      layerContext!.font = `${Math.max(7, cellHeight * 1.08)}px ui-monospace, Menlo, monospace`;
      layerContext!.textBaseline = 'middle';
      for (let y = 0; y < 100; y++) for (let x = 0; x < 200; x++) {
        const offset = (y * 200 + x) * 4;
        const r = pixels[offset], g = pixels[offset + 1], b = pixels[offset + 2];
        const light = Math.max(r, g, b);
        if (light < 17) continue;
        const glyph = glyphs[Math.min(glyphs.length - 1, Math.floor(Math.pow(light / 255, .85) * glyphs.length))];
        const color = g > b * 1.2
          ? `${Math.min(255, r * 1.5)},${Math.min(255, g * 2)},${Math.min(255, b * 1.65)}`
          : `${Math.min(255, r * 1.5 + b * .42)},${Math.min(255, g * 1.5)},${Math.min(255, b * 2)}`;
        layerContext!.fillStyle = `rgba(${color},${Math.min(1, .3 + light / 180)})`;
        layerContext!.fillText(glyph, x * cellWidth, y * cellHeight + cellHeight / 2);
      }
      cachedFrame = index;
      canvas.dataset.asciiReady = 'true';
    }
    function draw(now: number) {
      animation = requestAnimationFrame(draw);
      if (document.hidden || !width || !height) return;
      const position = reduced.matches ? 20 : Math.floor((now / (1000 / 15)) % 358);
      const index = position < 180 ? position : 358 - position;
      if (cachedFrame !== index) renderFrame(index);
      context!.drawImage(layer, 0, 0, width, height);
      const delta = previous ? Math.min(2, (now - previous) / 16.7) : 1;
      previous = now;
      context!.fillStyle = '#b9f7ff';
      for (const star of stars) {
        if (!reduced.matches) {
          if (pointer.active) {
            const dx = pointer.x - star.x, dy = pointer.y - star.y;
            const force = Math.min(.18, 120 / (dx * dx + dy * dy + 500));
            star.vx += dx * force * .016 * delta;
            star.vy += dy * force * .016 * delta;
          }
          star.vx *= .997;
          star.vy *= .997;
          star.x += star.vx * delta;
          star.y += star.vy * delta;
          if (star.x < 0 || star.x > width || star.y > height) resetStar(star, true);
        }
        context!.fillRect(star.x, star.y, star.size, star.size);
      }
    }
    function move(event: PointerEvent) {
      if (!interactive || event.pointerType === 'touch') return;
      const box = canvas.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
      pointer.active = true;
    }
    function leave() { pointer.active = false; }
    const stage = canvas.parentElement;
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    stage?.addEventListener('pointermove', move);
    stage?.addEventListener('pointerleave', leave);
    resize();
    animation = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animation);
      observer.disconnect();
      stage?.removeEventListener('pointermove', move);
      stage?.removeEventListener('pointerleave', leave);
    };
  });
</script>

<canvas bind:this={canvas} class="deviations-space" aria-hidden="true"></canvas>

<style>
  .deviations-space { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  .deviations-space[hidden] { display: none !important; }
</style>
