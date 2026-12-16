// Packs everything into one file that opens with a double-click: node tools/build.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const data = (p, type) => `data:${type};base64,${readFileSync(new URL(p, root)).toString('base64')}`;
const css = read('css/style.css').replace(/url\(\.\.\/(fonts\/[^)]+)\)/g, (m, p) => `url(${data(p, 'font/woff2')})`);
const words = readdirSync(new URL('i18n/', root)).filter((f) => f !== 'en.js').map((f) => read('i18n/' + f)).join('\n');
const photos = Object.fromEntries(readdirSync(new URL('assets/', root)).filter((f) => f.endsWith('.webp')).map((f) => [f.slice(0, -5), data('assets/' + f, 'image/webp')]));
const html = read('index.html')
  .replace('<link rel="stylesheet" href="css/style.css">', () => `<style>\n${css}</style>`)
  .replace('assets/logo.svg', () => data('assets/logo.svg', 'image/svg+xml'))
  .replace(/<script src="([^"]+)"><\/script>/g, (m, p) => `<script>\n${read(p)}${p === 'i18n/en.js' ? words : ''}</script>`)
  .replace('<script>\n// Shows the game.', () => `<script>window.PHOTOS=${JSON.stringify(photos)}</script>\n<script>\n// Shows the game.`);
mkdirSync(new URL('dist/', root), { recursive: true });
writeFileSync(new URL('dist/learn-ava.html', root), html);
console.log(`dist/learn-ava.html ${(html.length / 1048576).toFixed(1)} MB`);
