// Site-wide settings. Anything marked TODO(you) has to be filled in before
// the site can deploy: scripts/check-placeholders.mjs stops the build.

export const site = {
  name: 'Redhouane Lazib',
  description: 'AI Researcher and Full-Stack Developer',
  email: 'almajd3713@gmail.com',
  linkedin: 'https://www.linkedin.com/in/redhouane-lazib-676475276/',
  github: 'https://github.com/almajd3713',
};

// Comments through giscus (https://giscus.app). Leave repoId empty until
// Discussions is enabled on the repo and the giscus app is installed; the
// comments section stays hidden in the built site until then.
export const giscus = {
  repo: 'almajd3713/almajd3713.github.io',
  repoId: 'R_kgDOOaOfjw',
  category: 'Announcements',
  categoryId: 'DIC_kwDOOaOfj84DM6vn',
};

export const giscusReady = Boolean(giscus.repoId && giscus.categoryId);
