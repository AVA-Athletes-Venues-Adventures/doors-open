// Packs everything into one file that opens with a double-click: node tools/build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/, (m, p) => `<style>\n${read(p)}</style>`)
  .replace(/<script src="([^"]+)"><\/script>/g, (m, p) => `<script>\n${read(p)}</script>`);
mkdirSync(new URL('dist/', root), { recursive: true });
writeFileSync(new URL('dist/doors-open.html', root), html);
console.log(`dist/doors-open.html ${(html.length / 1024).toFixed(0)} KB`);
