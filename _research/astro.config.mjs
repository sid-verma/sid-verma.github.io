import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';

export default defineConfig({
  site: 'https://sid-verma.github.io',
  output: 'static',
  trailingSlash: 'always',
  integrations: [svelte()],
  build: { assets: '_research-assets' },
});
