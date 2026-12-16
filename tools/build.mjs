// node tools/build.mjs makes two things:
//   dist/learn-ava.html  everything in one file that opens with a double-click
//   dist/learn/          the folder for https://www.ava-fit.com/learn
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, cpSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const data = (p, type) => `data:${type};base64,${readFileSync(new URL(p, root)).toString('base64')}`;
const css = read('css/style.css').replace(/url\(\.\.\/(fonts\/[^)]+)\)/g, (m, p) => `url(${data(p, 'font/woff2')})`);
const words = readdirSync(new URL('i18n/', root)).filter((f) => f !== 'en.js').map((f) => read('i18n/' + f)).join('\n');
const photos = Object.fromEntries(readdirSync(new URL('assets/', root)).filter((f) => f.endsWith('.webp')).map((f) => [f.slice(0, -5), data('assets/' + f, 'image/webp')]));
const flags = Object.fromEntries(readdirSync(new URL('assets/flags/', root)).filter((f) => f.endsWith('.svg')).map((f) => [f.slice(0, -4), data('assets/flags/' + f, 'image/svg+xml')]));
const html = read('index.html')
  .replace('<link rel="stylesheet" href="css/style.css">', () => `<style>\n${css}</style>`)
  .replace('assets/logo.svg', () => data('assets/logo.svg', 'image/svg+xml'))
  .replace(/<script src="([^"]+)"><\/script>/g, (m, p) => `<script>\n${read(p)}${p === 'i18n/en.js' ? words : ''}</script>`)
  .replace('<script>\n// Shows the game.', () => `<script>window.PHOTOS=${JSON.stringify(photos)};window.FLAGS=${JSON.stringify(flags)}</script>\n<script>\n// Shows the game.`);
mkdirSync(new URL('dist/', root), { recursive: true });
writeFileSync(new URL('dist/learn-ava.html', root), html);
console.log(`dist/learn-ava.html ${(html.length / 1048576).toFixed(1)} MB`);

// The folder for AVA. Its addresses start with /learn/, because AVA's host shows the page at /learn without a slash at the end.
// Every address carries a short code made from the content, so nobody gets half an old version after an update.
const out = new URL('dist/learn/', root), parts = ['assets', 'css', 'data', 'fonts', 'i18n', 'js'];
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const hash = createHash('sha256').update(read('index.html'));
for (const p of parts) {
  cpSync(new URL(p, root), new URL(p, out), { recursive: true, filter: (f) => !f.endsWith('.DS_Store') });
  for (const f of readdirSync(new URL(p + '/', root), { recursive: true }).sort()) if (/\.\w+$/.test(f) && !f.endsWith('.DS_Store')) hash.update(f).update(readFileSync(new URL(`${p}/${f}`, root)));
}
const v = hash.digest('hex').slice(0, 8), title = 'Learn AVA', about = 'Learn AVA by playing. Short practice levels for event organisers, venues, communities, service providers, brands and guests, in 14 languages.', site = 'https://www.ava-fit.com';
const head = `<meta name="description" content="${about}">
<link rel="canonical" href="${site}/learn">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="AVA">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${about}">
<meta property="og:url" content="${site}/learn">
<meta property="og:image" content="${site}/learn/assets/share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">`;
writeFileSync(new URL('index.html', out), read('index.html')
  .replace('<meta name="robots" content="noindex">', () => head)
  .replace(/(href|src)="((?:css|js|i18n|data|assets)\/[^"]+)"/g, (m, a, p) => `${a}="/learn/${p}?v=${v}"`));
console.log(`dist/learn/ version ${v}`);
