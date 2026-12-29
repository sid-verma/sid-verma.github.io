import { posts, sequences, type Post, type Sequence } from './content';
import redirects from '../../.generated/legacy/_redirects?raw';

export type Route = {
  path: string;
  kind: 'post' | 'sequences' | 'sequence' | 'about' | 'contact' | 'categories' | 'alias' | 'lab';
  title: string;
  post?: Post;
  sequence?: Sequence;
  target?: string;
};

export function routes(): Route[] {
  const pages: Route[] = [
    ...posts.map(post => ({ path: post.path, kind: 'post' as const, title: post.title, post })),
    { path: '/sequences/', kind: 'sequences', title: 'Sequences' },
    ...sequences.map(sequence => ({ path: `/sequences/${sequence.slug}/`, kind: 'sequence' as const, title: sequence.title, sequence })),
    { path: '/about/', kind: 'about', title: 'About' },
    { path: '/contact/', kind: 'contact', title: 'Contact' },
    { path: '/categories/', kind: 'categories', title: 'Posts by Category' },
    { path: '/lab/causal/', kind: 'lab', title: 'What would have happened anyway?' },
  ];
  const paths = new Set(pages.map(page => page.path));
  if (paths.size !== pages.length) throw new Error('Public route ownership overlaps');
  const aliases = redirects.trim().split('\n');
  for (const line of aliases) {
    const [path, target] = line.trim().split(/\s+/);
    if (!paths.has(target)) throw new Error(`Unknown alias target ${target}`);
    if (!paths.has(path)) {
      pages.push({ path, kind: 'alias', title: 'Article moved', target });
      paths.add(path);
    }
  }
  return pages;
}
