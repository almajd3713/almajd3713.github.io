import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/writing/posts' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    // One line for the post list, RSS and link previews. If you leave it
    // out, the first lines of the post are used.
    summary: z.string().optional(),
    tags: z.array(z.string()).default([]),
    // Drafts show up in `npm run dev` and never in the built site.
    draft: z.boolean().default(false),
    // The post's LinkedIn version, linked under the comments.
    linkedin: z.url().optional(),
  }),
});

export const collections = { posts };
