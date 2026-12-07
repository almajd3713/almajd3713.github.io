// Fails when text marked TODO(you) is still waiting to be written, so
// placeholders never reach the live site. Drafts are skipped: they never publish.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const left = [];

function isDraft(text) {
  if (!text.startsWith('---')) return false;
  const end = text.indexOf('\n---', 3);
  return end > 0 && /^draft:\s*true\s*$/m.test(text.slice(3, end));
}

function scanMarkdown(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) scanMarkdown(path);
    else if (path.endsWith('.md')) {
      const text = readFileSync(path, 'utf8');
      if (isDraft(text)) continue;
      text.split('\n').forEach((line, i) => line.includes('TODO(you)') && left.push(`${path}:${i + 1}`));
    }
  }
}

scanMarkdown('src/writing');

// In the settings files, only string values count, not the comments that explain them.
for (const file of ['src/site.ts', 'src/research.ts']) {
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, i) => /['"`]TODO\(you\)/.test(line) && left.push(`${file}:${i + 1}`));
}

if (left.length > 0) {
  console.error('Still to write before the site can go live (marked TODO(you)):');
  for (const where of left) console.error(`  ${where}`);
  process.exit(1);
}
console.log('No TODO(you) placeholders left.');
