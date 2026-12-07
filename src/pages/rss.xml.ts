import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site } from '../site';
import { getPosts, newestFirst, summaryOf } from '../lib/posts';

export async function GET(context: APIContext) {
  const posts = newestFirst(await getPosts()).filter((post) => !post.data.draft);
  return rss({
    title: `${site.name}: blog`,
    description: site.description,
    site: context.site!,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      description: summaryOf(post),
      link: `/blog/${post.id}/`,
      categories: post.data.tags,
    })),
  });
}
