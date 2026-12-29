const { readFileSync } = require('node:fs');
const katex = require('katex');

const expressions = JSON.parse(readFileSync(0, 'utf8'));
const rendered = expressions.map(({ tex, display, vector }, index) => {
  try {
    return katex.renderToString(tex, {
      displayMode: display,
      output: vector ? 'mathml' : 'htmlAndMathml',
      throwOnError: true,
      strict: 'error',
      trust: false
    });
  } catch (error) {
    console.error(`Expression ${index + 1}: ${error.message}\n${tex}`);
    process.exitCode = 1;
    return null;
  }
});

if (!process.exitCode) process.stdout.write(JSON.stringify(rendered));
