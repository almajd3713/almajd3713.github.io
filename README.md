# almajd3713.github.io

My personal site and blog, built with [Astro](https://astro.build) and deployed to GitHub Pages.

## Writing

Everything you write lives in `src/writing/`:

- `intro.md` is the top of the home page.
- `about.md` is the About page. The contact links under it come from `src/site.ts`.
- `posts/` holds the blog, one Markdown file per post. The file name becomes the address: `posts/first-week.md` is `/blog/first-week/`.

### Images

Put images in `src/writing/images/` and point to them with a path relative to the file you're writing in:

```md
![What the image shows](../images/my-chart.png)                          <!-- in a post -->
![What the image shows](./images/me.jpg)                                 <!-- in about.md or intro.md -->
[![What the image shows](../images/demo.png)](https://example.com)       <!-- image that opens a link -->
```

The build turns them into compressed WebP files with their size set, so pages don't jump while loading. Don't use these paths inside raw HTML (`<img src="../images/...">`): they aren't rewritten there and the image breaks.

The Research page comes from `src/research.ts`: one entry per lab or research project, each with optional papers. Your name is set in bold in author lists. Projects come from `src/projects.ts` in the same way.

A post starts with a header like this:

```md
---
title: Your post title
date: 2026-12-01
summary: One line for the post list and link previews. Optional.
tags: [optional, tags]
linkedin: https://www.linkedin.com/posts/...   # optional, the post's LinkedIn version
draft: true
---
```

Keep `draft: true` while you write. Drafts show in `npm run dev` and stay off the live site. Delete the line to publish. Posts are numbered by date, oldest first.

## Run it locally

```bash
npm install
npm run dev      # http://localhost:4321
```

## The map on the home page

The home page shows the Bay of Algiers drawn from real elevation data: contour lines every 25 m, with every fourth one darker, and water lines along the coast. The hills are shaded by where the sun is over Algiers at that moment. After dark they get a soft light from the north-west instead. Hovering the map shows the coordinates and the height under the pointer.

- To see another time, add `?at=` to the address, for example `http://localhost:4321/?at=2026-11-24T07:50`.
- `npm run make:bay` redraws the map. It downloads the elevation tiles once and writes `src/lib/bay.json` (the lines) and `public/bay-height.png` (the heightmap used for shading). You only need it to change the map: the frame, the contour spacing or the water lines are constants at the top of `scripts/make-bay.mjs`.
- The elevation comes from [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), which are built from SRTM and other open datasets.

## Publish

Push to `main`. The GitHub Actions workflow first checks for text still marked `TODO(you)`, then builds and deploys the site. If the check fails, its log lists the files and lines to finish. Run `npm run check:placeholders` to see the same list locally.

## Comments

Comments use [giscus](https://giscus.app), which stores them in this repo's GitHub Discussions. They load only when a reader taps "Show comments", and posting one needs a GitHub account.

To set it up once:

1. Turn on Discussions in the repo settings.
2. Install the giscus app on this repo: https://github.com/apps/giscus
3. On https://giscus.app, enter the repo, choose the Announcements category, and copy `data-repo-id` and `data-category-id` into `src/site.ts`.

Moderate comments from the repo's Discussions tab.

## Projects

Projects are listed in `src/projects.ts`, with screenshots in `src/assets/projects/`. Each entry has a screenshot, one line, an optional command to try it, and links.
