import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { content, contentSchema } from '../src/lib/content.ts';

let equations = 0;
for (const post of content.posts) {
  const reference = await readFile(new URL(`../.generated/legacy${post.path}index.html`, import.meta.url), 'utf8');
  for (const heading of post.headings) {
    assert(reference.includes(`id="${heading.id}"`), `${post.source} lost heading ${heading.id}`);
  }
  const expressions = [...post.html.matchAll(/<annotation encoding="application\/x-tex">(.*?)<\/annotation>/gs)].map(match => match[1]);
  for (const expression of expressions) {
    assert(reference.includes(`<annotation encoding="application/x-tex">${expression}</annotation>`), `${post.source} changed an equation`);
  }
  equations += expressions.length;
  assert(!post.html.includes('{%'), `${post.source} has unrendered Liquid`);
}
const duplicate = structuredClone(content);
duplicate.posts.push(duplicate.posts[0]);
assert(!contentSchema.safeParse(duplicate).success, 'duplicate routes must fail validation');
const orphan = structuredClone(content);
orphan.data.sequences[0].posts.push('missing-post');
assert(!contentSchema.safeParse(orphan).success, 'missing sequence references must fail validation');
const unsafeTile = structuredClone(content);
unsafeTile.data.deviations[0].tiles[0].url = 'javascript:alert(1)';
assert(!contentSchema.safeParse(unsafeTile).success, 'tile links must reject executable protocols');
console.log(`Validated ${content.posts.length} article bodies, ${equations} equations, ${content.routes.length} reference routes, and invalid-data fixtures.`);
