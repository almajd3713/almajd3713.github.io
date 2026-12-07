import type { ImageMetadata } from 'astro';
import nanoscopeLight from './assets/projects/nanoscope-light.png';
import nanoscopeDark from './assets/projects/nanoscope-dark.png';

export interface Project {
  name: string;
  summary: string;
  shot: { light: ImageMetadata; dark?: ImageMetadata; alt: string };
  // Shell commands to try it, shown with a copy button.
  run?: { commands: string[]; after?: string };
  links: { label: string; href: string }[];
}

// Add a project by adding an entry here and its screenshot(s) under
// src/assets/projects/. The list shows in this order.
export const projects: Project[] = [
  {
    name: 'nanoscope',
    summary: 'Learn how small language models work, and test changes to them with confidence intervals.',
    shot: {
      light: nanoscopeLight,
      dark: nanoscopeDark,
      alt: 'The nanoscope model page: the block palette, the model code, its graph and the inspector',
    },
    run: {
      commands: ['pip install "nanoscope-lab[server]"', 'nanoscope serve --worker cpu'],
      after: '',
    },
    links: [
      { label: 'Source on GitHub', href: 'https://github.com/almajd3713/nanoscope' },
      { label: 'Package on PyPI', href: 'https://pypi.org/project/nanoscope-lab/' },
    ],
  },
];
