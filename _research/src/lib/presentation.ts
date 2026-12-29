import { content, sequences, type Post } from './content';

export function slugify(value: string) {
  return value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
}
export function formatDate(value: string, long = false) {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: long ? 'long' : 'short', day: 'numeric', timeZone: 'UTC',
  }).format(new Date(value));
}
export function truncate(value: string, length: number) {
  return value.length > length ? value.slice(0, length - 3) + '...' : value;
}
export function topicsFor(post: Post) {
  return sequences.filter(sequence => sequence.posts.includes(post.slug));
}
export function artFor(topic: string, key: string, fallback: number, width?: number) {
  const sizes = content.data.sequence_tile_art[topic]?.[key];
  return sizes
    ? `/assets/images/sequences/tiles/${topic}/${key}-${width ?? sizes[1]}.webp`
    : `/assets/images/sequences/provisional/composition-${fallback}.webp`;
}
