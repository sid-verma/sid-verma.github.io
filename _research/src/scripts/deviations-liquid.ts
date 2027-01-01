import fragmentSource from './deviations-liquid.glsl?raw';

const vertexSource = `attribute vec2 position;
varying vec2 vUv;
void main(){vUv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;

/** Original ambient wallpaper, loaded only by the Deviations layout. */
export function mountLiquidWallpaper(canvas: HTMLCanvasElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 720px)');
  const events = new AbortController();
  const interactive = canvas.hasAttribute('data-liquid-interactive');
  const wake = new Float32Array(12);
  const stamps = new Float64Array(4);
  let nextStamp = 0;
  let lastStamp = -Infinity;
  let gl: WebGLRenderingContext | null = null;
  let program: WebGLProgram | null = null;
  let buffer: WebGLBuffer | null = null;
  let uniforms: Record<string, WebGLUniformLocation | null> = {};
  let frame = 0, previous = 0, elapsed = 4;
  let visible = false, disposed = false, unavailable = false;
  let dark = document.documentElement.dataset.theme === 'dark';

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
  }
  function release() {
    if (buffer) gl?.deleteBuffer(buffer);
    if (program) gl?.deleteProgram(program);
    buffer = null;
    program = null;
  }
  function initialize() {
    gl ??= canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl || gl.isContextLost()) return false;
    const shaders: WebGLShader[] = [];
    try {
      for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
        const shader = gl.createShader(type);
        if (!shader) throw new Error('Shader allocation failed');
        shaders.push(shader);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error('Shader compilation failed');
      }
      program = gl.createProgram();
      if (!program) throw new Error('Program allocation failed');
      shaders.forEach(shader => gl!.attachShader(program!, shader));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Program linking failed');
      gl.useProgram(program);
      buffer = gl.createBuffer();
      if (!buffer) throw new Error('Buffer allocation failed');
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, 'position');
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      uniforms = Object.fromEntries(['resolution', 'time', 'dark', 'depth', 'spectrum', 'wake[0]'].map(name => [name, gl!.getUniformLocation(program!, name)]));
      return true;
    } catch {
      release();
      return false;
    } finally {
      shaders.forEach(shader => gl!.deleteShader(shader));
    }
  }
  function draw() {
    if (!gl || !program || gl.isContextLost()) return;
    gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
    gl.uniform1f(uniforms.time, elapsed);
    gl.uniform1f(uniforms.dark, dark ? 1 : 0);
    gl.uniform1f(uniforms.depth, .7);
    // Elapsed shader time runs at .28 of wall time. One spectrum pass takes about two minutes.
    gl.uniform1f(uniforms.spectrum, interactive ? (elapsed - 4) / (.28 * 126) : -1);
    if (interactive) {
      const now = performance.now();
      for (let i = 0; i < stamps.length; i++) {
        const fade = stamps[i] ? Math.max(0, 1 - (now - stamps[i]) / 1800) : 0;
        wake[i * 3 + 2] = fade * fade;
      }
      gl.uniform3fv(uniforms['wake[0]'], wake);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
  function resize() {
    if (!gl || !program || reduced.matches) return;
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    // Bound pixel work on large/retina displays and use a lighter mobile budget.
    const scale = Math.min(devicePixelRatio || 1, compact.matches ? 1 : 1.5,
      Math.sqrt((compact.matches ? 650_000 : 1_400_000) / (box.width * box.height)));
    canvas.width = Math.max(1, Math.round(box.width * scale));
    canvas.height = Math.max(1, Math.round(box.height * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    draw();
  }
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    if (now - previous < 1000 / (compact.matches ? 20 : 30)) return;
    elapsed += previous ? Math.min((now - previous) / 1000, .1) * .28 : 0;
    previous = now;
    draw();
  }
  function update() {
    stop();
    if (disposed || unavailable) return;
    if (reduced.matches) { canvas.dataset.wallpaperState = 'static'; return; }
    if (!visible || document.hidden) return;
    if (!program && !initialize()) {
      unavailable = true;
      canvas.dataset.wallpaperState = 'unavailable';
      return;
    }
    resize();
    canvas.dataset.wallpaperState = 'running';
    frame = requestAnimationFrame(tick);
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const intersectionObserver = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; update(); });
  intersectionObserver.observe(canvas);
  const themeObserver = new MutationObserver(() => {
    dark = document.documentElement.dataset.theme === 'dark';
    if (!reduced.matches) draw();
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const options = { signal: events.signal };
  if (interactive) {
    canvas.parentElement?.addEventListener('pointermove', event => {
      const now = performance.now();
      if (event.pointerType === 'touch' || reduced.matches || !frame || now - lastStamp < 55) return;
      // The canvas stays pointer-transparent. Capture motion over the grid as well.
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const x = (event.clientX - box.left) / box.width;
      const y = 1 - (event.clientY - box.top) / box.height;
      if (x < 0 || x > 1 || y < 0 || y > 1) return;
      const index = nextStamp * 3;
      wake[index] = x;
      wake[index + 1] = y;
      stamps[nextStamp] = lastStamp = now;
      nextStamp = (nextStamp + 1) % stamps.length;
    }, { ...options, passive: true });
  }
  reduced.addEventListener('change', update, options);
  compact.addEventListener('change', update, options);
  document.addEventListener('visibilitychange', update, options);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault(); stop(); release(); canvas.dataset.wallpaperState = 'context-lost';
  }, options);
  canvas.addEventListener('webglcontextrestored', () => { unavailable = false; update(); }, options);
  function dispose() {
    disposed = true;
    stop();
    resizeObserver.disconnect(); intersectionObserver.disconnect(); themeObserver.disconnect();
    events.abort();
    release();
  }
  window.addEventListener('pagehide', event => event.persisted ? stop() : dispose(), options);
  window.addEventListener('pageshow', update, options);
  document.addEventListener('astro:before-swap', dispose, options);
}
