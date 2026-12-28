// Run from the repository root with Mermaid CLI 11.12.0 on PATH.
// Set CHROME_BIN to use an existing Chromium installation.
const { createHash } = require('node:crypto');
const { mkdtempSync, readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { execFileSync } = require('node:child_process');

const output = 'assets/diagrams/rendered';
const scratch = mkdtempSync(join(tmpdir(), 'article-diagrams-'));
const config = join(scratch, 'mermaid.json');
const puppeteer = join(scratch, 'puppeteer.json');
const sourceFile = join(scratch, 'diagram.mmd');

writeFileSync(config, JSON.stringify({
  theme: 'base',
  securityLevel: 'strict',
  deterministicIds: true,
  deterministicIDSeed: 'sidv',
  htmlLabels: false,
  fontFamily: 'Arial, sans-serif',
  themeVariables: {
    primaryColor: '#e6ece2',
    primaryTextColor: '#202a23',
    primaryBorderColor: '#9aaf9a',
    secondaryColor: '#eaeef4',
    tertiaryColor: '#f3eee3',
    lineColor: '#56665d',
    background: '#f8f9f6',
    fontSize: '16px'
  }
}));
writeFileSync(puppeteer, JSON.stringify({ executablePath: process.env.CHROME_BIN }));
mkdirSync(output, { recursive: true });

try {
  for (const file of readdirSync('_posts').filter(name => name.endsWith('.md'))) {
    const markdown = readFileSync(join('_posts', file), 'utf8');
    for (const match of markdown.matchAll(/^```mermaid[^\S\n]*\n([\s\S]*?)^```[^\S\n]*$/gm)) {
      const source = match[1].trim();
      const slug = createHash('sha256').update(source).digest('hex').slice(0, 16);
      const svg = join(output, slug + '.svg');
      if (existsSync(svg) && !process.argv.includes('--force')) continue;
      writeFileSync(sourceFile, source);
      console.log(file, svg);
      execFileSync(process.env.MMDC || 'mmdc', [
        '-i', sourceFile, '-o', svg, '-c', config, '-p', puppeteer, '-b', '#f8f9f6'
      ], { stdio: 'inherit' });
    }
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
