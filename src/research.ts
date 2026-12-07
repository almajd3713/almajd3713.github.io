// The Research page. Add a new entry for each lab, thesis or research
// project; newest first. Anything marked TODO(you) stops the deploy until
// it's written (scripts/check-placeholders.mjs).
//
// To show an image with an entry (a figure, a diagram, a poster), put the
// file in src/assets/research/, import it at the top of this file and add it
// to the entry:
//
//   import pipeline from './assets/research/pipeline.png';
//   ...
//   image: { src: pipeline, alt: 'What the image shows', caption: 'Optional line under it' },
//
// Add `link: 'https://...'` to the image to make it open a page when clicked.
// Without a link, clicking it opens the full-size image.

import type { ImageMetadata } from 'astro';

export interface Paper {
  title: string;
  authors: string[]; // in the paper's order; your name is set in bold
  venue: string; // without the year, e.g. 'FLLM' or 'arXiv preprint'
  year: number;
  links: { label: string; href: string }[]; // PDF, arXiv, code, slides…
}

export interface Research {
  title: string; // the project, or your position in a lab
  where: string; // lab and institution
  role: string;
  period: string; // e.g. '2026 – now'
  summary: string; // two or three sentences, in your words
  links: { label: string; href: string }[];
  image?: { src: ImageMetadata; alt: string; caption?: string; link?: string };
  papers?: Paper[];
}

// How your name is written in author lists, so it can be set in bold.
export const me = 'Redhouane Lazib';

export const research: Research[] = [
  {
    title: 'HW/SW HAL-based Embedded Systems development',
    where: 'Agentic Design Synthesis Lab, University of Southern Denmark',
    role: "Master's student",
    period: '2026-2027',
    summary: 'Development of Agentic HW/SW Low-Level Solutions that focus on privacy and transparency, while staying on-par with Frontier Solutions.',
    links: [{ label: 'SDU Agentic Lab', href: 'https://www.agentic-ds.sdu.dk/' }],
    papers: [],
  },
];
