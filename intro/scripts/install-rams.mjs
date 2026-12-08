import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const installer = new URL('../public/rams-source/tools/install.mjs', root);
const items = [
  'motion-carousel',
  'motion-color-picker',
  'motion-donut-chart',
  'motion-elastic-slider',
  'motion-image-compare',
  'motion-scrub-input',
  'motion-segmented-control',
];

execFileSync(process.execPath, [
  fileURLToPath(installer), '--target', fileURLToPath(root), '--items', items.join(','),
]);

const credits = [
  'Prints: PabloZarate™. The original artworks are served by Lab.',
  'Portrait: cropped from Pablo Zárate’s About page (https://pablozarate.com/about).',
  `RAMS components: ${items.join(', ')}.`,
  ...['LICENSE', 'NOTICE.md', 'licenses/ARC-LICENSE.txt', 'fonts/OFL.txt'].map(
    file => readFileSync(new URL(`src/rams/${file}`, root), 'utf8').trim(),
  ),
];

writeFileSync(new URL('public/credits.txt', root), credits.join('\n\n') + '\n');
