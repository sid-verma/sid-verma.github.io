import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import mdx from '@astrojs/mdx';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import markdownTables from './scripts/rehype-markdown-tables.mjs';
import { unified } from '@astrojs/markdown-remark';

export default defineConfig({
  srcDir: process.env.RESEARCH_FIXTURES === '1' ? './preview' : './src',
  publicDir: process.env.RESEARCH_FIXTURES === '1' ? './preview/public' : './.generated/public',
  outDir: process.env.RESEARCH_FIXTURES === '1' ? './dist-fixtures' : './dist',
  site: 'https://sid-verma.github.io',
  output: 'static',
  trailingSlash: 'always',
  integrations: [svelte(), mdx()],
  markdown: { processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex, markdownTables] }) },
  build: { assets: '_research-assets' },
});
