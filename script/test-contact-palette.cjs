// The contact page uses the same blue palette as the header and footer (light theme), keeps the site's dark
// tokens in dark mode, and brands the Cal.com booking modal to match.
const { chromium } = require('node:module').createRequire(process.env.REA_ENTRY)('playwright-core');
const base = process.env.BLOG_URL || 'http://127.0.0.1:4341';

const parse = value => ((value.match(/rgba?\([^)]*\)/) || [value])[0].match(/[\d.]+/g) || []).slice(0, 4).map(Number);
const hsl = ([r, g, b]) => {
  [r, g, b] = [r / 255, g / 255, b / 255];
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? 60 * (((g - b) / d) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  return { h: (h + 360) % 360, s, l };
};
const luminance = rgb => {
  const [r, g, b] = rgb.slice(0, 3).map(c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
  return .2126 * r + .7152 * g + .0722 * b;
};
const contrast = (a, b) => { const [x, y] = [luminance(parse(a)), luminance(parse(b))].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const isGreen = value => { const c = parse(value); if (c[3] === 0) return false; const { h, s } = hsl(c); return h >= 75 && h <= 170 && s > .08; };
const isBlue = value => { const { h, s } = hsl(parse(value)); return h >= 180 && h <= 215 && s > .15; };

(async () => {
  const failures = [];
  const check = (ok, message) => { if (!ok) failures.push(message); };
  const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  try {
    for (const theme of ['light', 'dark']) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      await page.route('https://app.cal.com/**', route => route.abort());
      await page.addInitScript(t => { try { localStorage.setItem('theme', t); } catch {} }, theme);
      await page.goto(base + '/contact/', { waitUntil: 'load' });
      await page.evaluate(t => document.documentElement.setAttribute('data-theme', t), theme);
      const m = await page.evaluate(() => {
        const cs = selector => getComputedStyle(document.querySelector(selector));
        const root = getComputedStyle(document.documentElement);
        const colors = [];
        for (const el of document.querySelectorAll('.contact-postcard, .contact-postcard *')) {
          const s = getComputedStyle(el);
          colors.push([el.className || el.tagName, 'color', s.color], [el.className || el.tagName, 'background', s.backgroundColor]);
          if (parseFloat(s.borderTopWidth)) colors.push([el.className || el.tagName, 'border', s.borderTopColor]);
          if (parseFloat(s.borderLeftWidth)) colors.push([el.className || el.tagName, 'border', s.borderLeftColor]);
          if (s.boxShadow !== 'none') colors.push([el.className || el.tagName, 'shadow', s.boxShadow]);
        }
        const probe = value => { const p = document.createElement('i'); p.style.color = value; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; };
        return {
          colors,
          card: { bg: cs('.contact-postcard').backgroundColor, border: cs('.contact-postcard').borderTopColor },
          title: cs('.contact-postcard__intro h1').color, body: cs('.contact-postcard__intro p').color,
          heading: cs('.contact-postcard__booking h2').color, social: cs('.contact-postcard__socials a').color,
          button: { bg: cs('.contact-postcard__book').backgroundColor, text: cs('.contact-postcard__book').color },
          headerText: probe(root.getPropertyValue('--site-header-text')), headerAccent: probe(root.getPropertyValue('--site-header-accent')),
          textPrimary: probe(root.getPropertyValue('--text-primary')), bgSecondary: probe(root.getPropertyValue('--bg-secondary')),
          calUi: (window.Cal?.ns?.['30m']?.q || []).filter(args => args[0] === 'ui').map(args => args[1]),
        };
      });
      await page.hover('.contact-postcard__book');
      await page.waitForTimeout(250);
      const hover = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.contact-postcard__book')); return { bg: s.backgroundColor, text: s.color }; });
      const where = `${theme}:`;
      for (const [el, prop, value] of m.colors) check(!isGreen(value), `${where} ${el} ${prop} is green (${value})`);
      check(contrast(m.button.text, m.button.bg) >= 4.5, `${where} button contrast ${contrast(m.button.text, m.button.bg).toFixed(2)}`);
      check(contrast(hover.text, hover.bg) >= 4.5, `${where} hovered button contrast ${contrast(hover.text, hover.bg).toFixed(2)}`);
      check(contrast(m.body, m.card.bg) >= 7, `${where} body text contrast ${contrast(m.body, m.card.bg).toFixed(2)}`);
      if (theme === 'light') {
        for (const [name, value] of Object.entries({ title: m.title, body: m.body, heading: m.heading, social: m.social })) {
          check(value === m.headerText, `${where} ${name} ${value} should use the header text blue ${m.headerText}`);
        }
        check(m.button.bg === m.headerAccent, `${where} button ${m.button.bg} should use the header accent ${m.headerAccent}`);
        check(isBlue(hover.text) || isBlue(hover.bg), `${where} hovered button is not blue (${JSON.stringify(hover)})`);
        check(isBlue(m.card.border), `${where} card border ${m.card.border} is not blue`);
        const bg = hsl(parse(m.card.bg));
        check(bg.l > .95 && (bg.s < .05 || (bg.h >= 180 && bg.h <= 215)), `${where} card paper ${m.card.bg} should be white or a cool blue tint`);
      } else {
        check(m.title === m.textPrimary && m.card.bg === m.bgSecondary, `${where} dark mode should keep the site's dark tokens`);
      }
      const brand = m.calUi.map(ui => ui?.cssVarsPerTheme?.[theme]?.['cal-brand']).find(Boolean);
      const expectedBrand = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue(document.documentElement.dataset.theme === 'dark' ? '--accent' : '--site-header-accent').trim());
      check(brand && brand.toLowerCase() === expectedBrand.toLowerCase(), `${where} Cal.com brand ${brand} should be ${expectedBrand}`);
      await page.close();
    }
  } finally { await browser.close(); }
  if (failures.length) { console.error(`${failures.length} failures:\n${[...new Set(failures)].join('\n')}`); process.exitCode = 1; }
  else console.log('Verified the contact page palette in light and dark themes and the Cal.com brand color.');
})().catch(error => { console.error(error); process.exitCode = 1; });
