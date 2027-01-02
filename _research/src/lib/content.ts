import { z } from 'astro/zod';
import snapshot from '../../.generated/content.json' with { type: 'json' };

const publicPath = z.string().regex(/^\/(?:[a-z0-9-]+\/)*$/);
const tileDestination = z.union([publicPath, z.url({ protocol: /^https$/ })]);
const postSchema = z.object({
  id: z.string(), source: z.string(), path: publicPath, slug: z.string(),
  title: z.string().min(1), date: z.iso.datetime({ offset: true }),
  layout: z.string(), hidden: z.boolean(),
  tags: z.array(z.string()), categories: z.array(z.string()),
  excerpt: z.string(), description: z.string(), html: z.string(), minutes: z.number().int().positive(),
  article: z.object({
    opening: z.string(), html: z.string(),
    sections: z.array(z.object({
      kind: z.enum(['references', 'evidence', 'questions']), title: z.string(), id: z.string(),
      count: z.number().int().nonnegative(), html: z.string().optional(),
      items: z.array(z.object({ title: z.string(), html: z.string() })).optional(),
    })),
  }),
  headings: z.array(z.object({ id: z.string(), text: z.string(), level: z.number().int() })),
});
const sequenceSchema = z.object({
  slug: z.string(), title: z.string(), description: z.string(),
  eyebrow: z.string(), panel: z.number().int(), accent: z.string(), posts: z.array(z.string()),
});
const photoSchema = z.object({
  src: z.string().regex(/^\/assets\/images\/pixels\/[a-z0-9-]+\.(?:webp|jpe?g|png|avif)$/),
  width: z.number().int().positive(), height: z.number().int().positive(),
  title: z.string().min(1), place: z.string().optional(), year: z.union([z.string(), z.number()]).optional(),
  description: z.string().optional(), alt: z.string().min(1), placeholder: z.boolean().optional(),
});

export const contentSchema = z.object({
  version: z.literal(1),
  posts: z.array(postSchema),
  routes: z.array(z.object({ path: publicPath, ids: z.array(z.string()), title: z.string() })),
  site: z.object({
    title: z.string(), name: z.string(), description: z.string(),
    author: z.looseObject({ name: z.string() }), words_per_minute: z.number(),
  }),
  data: z.object({
    navigation: z.object({ main: z.array(z.object({ title: z.string(), url: publicPath })) }),
    sequences: z.array(sequenceSchema),
    sequence_tile_art: z.record(z.string(), z.record(z.string(), z.array(z.number().positive()))),
    article_banner_art: z.record(z.string(), z.array(z.object({
      src: z.string(), width: z.number().int().positive(), height: z.number().int().positive(),
    })).min(1)),
    about_resume: z.record(z.string(), z.unknown()),
    deviations: z.array(z.object({ name: z.string(), tiles: z.array(z.object({
      name: z.string(), url: tileDestination, icon: z.string(), credit: z.string(), credit_url: z.url(),
      landing_url: publicPath.optional(), art: z.string().optional(),
    })) })),
    pixels: z.array(photoSchema).min(1),
  }),
}).superRefine((content, context) => {
  const paths = content.posts.map(post => post.path);
  const slugs = new Set(content.posts.map(post => post.slug));
  if (new Set(paths).size !== paths.length || slugs.size !== content.posts.length) {
    context.addIssue({ code: 'custom', message: 'Post paths and slugs must be unique' });
  }
  for (const sequence of content.data.sequences) {
    if (new Set(sequence.posts).size !== sequence.posts.length || sequence.posts.some(slug => !slugs.has(slug))) {
      context.addIssue({ code: 'custom', message: `Invalid post membership in ${sequence.slug}` });
    }
  }
});

export const content = contentSchema.parse(snapshot);
export type Post = z.infer<typeof postSchema>;
export type Sequence = z.infer<typeof sequenceSchema>;
export type Photo = z.infer<typeof photoSchema>;
export const posts = content.posts;
export const postBySlug = new Map(posts.map(post => [post.slug, post]));
export const sequences = content.data.sequences;
