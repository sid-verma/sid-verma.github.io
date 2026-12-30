import { content, type Post } from './content';

export function citationFor(post: Post) {
  const date = new Date(post.date);
  const year = date.getUTCFullYear();
  const url = `https://sid-verma.github.io${post.path}`;
  const author = content.site.author.name || content.site.name;
  const key = `verma${year}${post.slug.replace(/[^a-z0-9]/g, '')}`;
  const tex = (value: string) => value.replace(/[\\{}%&#_$]/g, character => character === '\\' ? '\\textbackslash{}' : '\\' + character);
  return {
    url, author,
    plain: `${author} (${year}). ${post.title}. ${content.site.title}. ${url}`,
    bibtex: `@misc{${key},\n  author = {${tex(author)}},\n  title = {{${tex(post.title)}}},\n  year = {${year}},\n  month = {${date.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' })}},\n  howpublished = {${tex(content.site.title)}},\n  url = {${url}}\n}`,
  };
}
