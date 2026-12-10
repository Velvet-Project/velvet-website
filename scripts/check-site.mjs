import { readdir, readFile, stat } from 'node:fs/promises';
import { resolve, join, extname, relative } from 'node:path';

// The artifact boundary protects Pages subpath deployment and public/private separation.
// It catches broken generated links and accidental private inputs without coupling to templates.
const root = resolve('dist');
const base = `/${(process.env.BASE_PATH || '').replace(/^\/+|\/+$/g, '')}`.replace(/\/$/, '');
const errors = [];
async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map(entry => entry.isDirectory() ? walk(join(directory, entry.name)) : join(directory, entry.name)))).flat();
}
const files = await walk(root);
const pages = files.filter(file => extname(file) === '.html');
const cache = new Map();
async function contents(file) {
  if (!cache.has(file)) cache.set(file, await readFile(file, 'utf8'));
  return cache.get(file);
}
let links = 0;
for (const page of pages) {
  const html = await contents(page);
  const route = relative(root, page).replaceAll('\\', '/').replace(/index\.html$/, '');
  const pageUrl = new URL(`${base}/${route}`, 'https://artifact.invalid');
  const urls = [...html.matchAll(/\b(?:href|src|poster)="([^"]+)"/g)].map(match => match[1]);
  for (const match of html.matchAll(/\bsrcset="([^"]+)"/g)) urls.push(...match[1].split(',').map(candidate => candidate.trim().split(/\s+/)[0]));
  for (const raw of urls) {
    if (/^(?:https?:|data:|mailto:|tel:)/.test(raw)) continue;
    const target = new URL(raw.replaceAll('&amp;', '&'), pageUrl);
    const pathname = decodeURIComponent(target.pathname);
    links++;
    if (base && pathname !== base && !pathname.startsWith(`${base}/`)) {
      errors.push(`${route}: URL escapes Pages base: ${raw}`);
      continue;
    }
    let file = resolve(root, `.${pathname.slice(base.length)}`);
    if (file !== root && !file.startsWith(`${root}/`)) { errors.push(`${route}: invalid path ${raw}`); continue; }
    try {
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      await stat(file);
      if (target.hash && extname(file) === '.html') {
        const ids = [...(await contents(file)).matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
        if (!ids.includes(decodeURIComponent(target.hash.slice(1)))) errors.push(`${route}: missing anchor ${raw}`);
      }
    } catch { errors.push(`${route}: missing local resource ${raw}`); }
  }
}
for (const file of files.filter(file => ['.html', '.js', '.css', '.json', '.map', '.txt', '.svg'].includes(extname(file)))) {
  const text = await contents(file);
  const privatePath = /\/(?:Users|home)\/[^/\s"<>]+\//;
  const approvedProjectLinks = new Set(['https://github.com/Velvet-Project', 'https://github.com/Velvet-Project/velvet']);
  const projectLinks = [...text.matchAll(/https:\/\/github\.com\/Velvet-Project(?:\/[A-Za-z0-9._-]+)?/g)].map(match => match[0]);
  if (privatePath.test(text) || projectLinks.some(link => !approvedProjectLinks.has(link))) errors.push(`${relative(root, file)}: unapproved path or project link in public output`);
}
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
else console.log(`Verified ${pages.length} static pages and ${links} local links/assets under ${base || '/'}. No private workspace references found.`);
