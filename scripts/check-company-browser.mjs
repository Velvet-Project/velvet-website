import { createServer } from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { resolve, join, extname } from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const root = resolve('dist');
const base = `/${(process.env.BASE_PATH || '').replace(/^\/+|\/+$/g, '')}`.replace(/\/$/, '');
const types = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    assert.ok(!base || path.startsWith(`${base}/`));
    let file = resolve(root, `.${path.slice(base.length)}`);
    assert.ok(file.startsWith(`${root}/`) || file === root);
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
    res.end(await readFile(file));
  } catch { res.writeHead(404); res.end('Not found'); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch({ headless: true });
  await mkdir('.impeccable/review', { recursive: true });
  for (const width of [1440, 390, 320]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    const errors = [];
    const external = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    page.on('request', request => { if (!request.url().startsWith(origin) && !request.url().startsWith('data:')) external.push(request.url()); });
    for (const route of ['', 'privacy/', 'terms/', 'contact/', 'credits/', '404.html']) {
      await page.goto(`${origin}${base}/${route}`);
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator('h1').count(), 1);
      assert.equal(await page.locator('main').count(), 1);
      assert.equal(await page.locator('html').getAttribute('lang'), 'en');
      assert.equal(await page.locator('a[href^="mailto:"]').count(), 0, 'Only verified email contacts may be advertised');
      assert.equal(await page.locator('script').count(), 0, 'Company pages need no client scripts');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${width} ${route}: overflow`);
      const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      assert.deepEqual(audit.violations.map(item => ({ id: item.id, nodes: item.nodes.map(node => node.target) })), [], `${width} ${route}: accessibility`);
      if (route === '') {
        await page.locator('picture img').evaluate(image => image.decode());
        await page.screenshot({ path: `.impeccable/review/company-${width}.png`, fullPage: true });
        await page.locator('video').evaluate(async video => {
          await video.play();
          video.pause();
        });
      }
    }
    await page.goto(`${origin}${base}/`);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Skip to content');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'content');
    await page.getByRole('navigation', { name: 'Primary', exact: true }).getByRole('link', { name: 'Contact', exact: true }).click();
    assert.match(page.url(), /\/contact\/$/);
    assert.equal(await page.getByRole('navigation', { name: 'Primary', exact: true }).getByRole('link', { name: 'Contact', exact: true }).getAttribute('aria-current'), 'page');
    assert.deepEqual(errors, []);
    assert.deepEqual(external, [], 'Static pages must not request third-party assets');
    await context.close();
  }
  console.log(`Company pages: desktop/mobile delivery, accessibility, keyboard navigation and local-only assets passed under ${base || '/'}.`);
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
