// Copies the single-file production build into the Cloudflare Worker so it
// can be served at /family without any extra asset requests.
import { copyFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(here, '../dist/index.html');
const dest = resolve(here, '../../cloudflare-worker-source/family.html');

if (!existsSync(src)) {
  console.error('Missing dist/index.html - run "npm run build" first.');
  process.exit(1);
}

copyFileSync(src, dest);
console.log('Copied dist/index.html -> cloudflare-worker-source/family.html');
