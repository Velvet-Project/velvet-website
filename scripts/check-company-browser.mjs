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
  for (const width of [1440, 912, 390, 320]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    await page.addInitScript(() => {
      // A document can reach load before its first paint. Wait for the reveal and
      // finish the transition before testing it or navigating with the keyboard.
      window.addEventListener('pagereveal', async event => {
        await event.viewTransition?.finished;
        window.hadTransition = Boolean(event.viewTransition);
      }, { once: true });
    });
    const waitForReveal = async () => {
      await page.waitForFunction(() => typeof window.hadTransition === 'boolean');
      return page.evaluate(() => window.hadTransition);
    };
    const errors = [];
    const external = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    page.on('request', request => { if (!request.url().startsWith(origin) && !request.url().startsWith('data:')) external.push(request.url()); });
    const primary = page.getByRole('navigation', { name: 'Primary', exact: true });
    const footer = page.getByRole('navigation', { name: 'Footer', exact: true });
    const home = `${origin}${base}/`;
    for (const route of ['', 'native-apps/', 'privacy/', 'terms/', 'contact/', 'credits/', '404.html']) {
      await page.goto(`${home}${route}`);
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator('h1').count(), 1);
      assert.equal(await page.locator('main').count(), 1);
      assert.equal(await page.locator('html').getAttribute('lang'), 'en');
      assert.equal(await page.locator('a[href^="mailto:"]').count(), 0, 'Only verified email contacts may be advertised');
      assert.equal(await page.locator('script').count(), 0, 'Company pages need no client scripts');
      for (const nav of [primary, footer]) {
        for (const [name, path] of [['Features', '#features'], ['Native Apps', 'native-apps/']]) {
          const link = nav.getByRole('link', { name, exact: true });
          assert.equal(await link.getAttribute('href'), `${base}/${path}`);
          assert.ok(await link.isVisible());
        }
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${width} ${route}: overflow`);
      const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      assert.deepEqual(audit.violations.map(item => ({ id: item.id, nodes: item.nodes.map(node => node.target) })), [], `${width} ${route}: accessibility`);
      if (route === 'native-apps/') {
        assert.ok(await page.getByText('Coming soon', { exact: true }).isVisible());
        assert.ok(await page.getByRole('heading', { name: 'Use Velvet Web today' }).isVisible());
        assert.equal(await page.getByRole('link', { name: 'Installation guide' }).getAttribute('href'),
          'https://github.com/Velvet-Project/velvet/blob/main/docs/install.md');
        assert.equal(await page.locator('a[download], a[href*="apps.apple.com"], a[href*="play.google.com"]').count(), 0);
        await page.locator('figure img').evaluate(img => img.decode());
        await page.screenshot({ path: `.impeccable/review/native-apps-${width}.png`, fullPage: true });
      }
      if (route === 'contact/') {
        const project = 'https://github.com/Velvet-Project/velvet';
        for (const path of ['issues/new/choose', 'security/policy', 'security/advisories/new']) {
          assert.ok(await page.locator(`main a[href="${project}/${path}"]`).isVisible(), path);
        }
      }
      if (route === '') {
        const scenes = page.getByRole('radio', { name: 'Scenes' });
        const films = page.getByRole('radio', { name: 'Films' });
        await scenes.focus();
        for (const [control, name, key] of [[scenes, 'scenes', null], [films, 'films', 'ArrowRight'], [scenes, 'scenes', 'ArrowLeft']]) {
          if (key) await page.keyboard.press(key);
          assert.ok(await control.isChecked());
          const image = page.locator('picture img:visible');
          assert.equal(await image.count(), 1);
          const src = await image.evaluate(async img => { await img.decode(); return img.currentSrc; });
          assert.ok(src.includes(`velvet-web-${name}-${width <= 608 ? 'mobile' : 'desktop'}`), src);
        }
        await page.mouse.click(1, 1);
        await page.evaluate(() => Promise.all(document.getAnimations()
          .filter(animation => animation.timeline === document.timeline)
          .map(animation => animation.finished.catch(() => {}))));
        // Before the walkthrough scrolls into view, its frame is at maximum displacement.
        const captionGap = await page.locator('#walkthrough').evaluate(caption =>
          caption.getBoundingClientRect().top - caption.previousElementSibling.getBoundingClientRect().bottom);
        assert.ok(captionGap >= 8, `${width}: walkthrough caption gap is ${captionGap}px`);
        await page.screenshot({ path: `.impeccable/review/company-${width}.png`, fullPage: true });
        await page.locator('video').evaluate(async video => {
          await video.play();
          video.pause();
        });
      }
    }
    await page.goto(home);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Skip to content');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'content');
    await primary.getByRole('link', { name: 'Contact', exact: true }).click();
    assert.match(page.url(), /\/contact\/$/);
    assert.equal(await primary.getByRole('link', { name: 'Contact', exact: true }).getAttribute('aria-current'), 'page');
    const contactTransition = await waitForReveal();
    if (width === 1440) {
      assert.equal(contactTransition, true, 'Contact route transition');
      await page.goto(home);
      const lightPosition = () => page.locator('#Scenes .stage').evaluate(async stage => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return getComputedStyle(stage, '::before').transform;
      });
      const start = await lightPosition();
      await page.evaluate(() => scrollBy(0, 380));
      assert.notEqual(await lightPosition(), start, 'Scroll should move the frame lighting');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      assert.equal(await lightPosition(), 'none');
      await page.getByRole('group').getByText('Films', { exact: true }).click();
      assert.ok(await page.locator('#Films').isVisible());
      assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
      await page.getByRole('link', { name: 'Get help' }).click();
      await page.waitForLoadState();
      assert.equal(await waitForReveal(), false, 'Reduced motion navigation');
    }

    const nativeApps = primary.getByRole('link', { name: 'Native Apps' });
    await nativeApps.focus();
    await page.keyboard.press('Enter');
    await page.waitForURL(`${home}native-apps/`);
    assert.equal(await nativeApps.getAttribute('aria-current'), 'page');
    await waitForReveal();
    await primary.getByRole('link', { name: 'Features' }).focus();
    await page.keyboard.press('Enter');
    await page.waitForURL(`${home}#features`);
    await waitForReveal();
    await page.locator('#features:focus').waitFor();
    const features = page.getByRole('region', { name: 'Features' });
    for (const name of ['Velvet Server', 'Velvet Web']) {
      assert.ok(await features.getByRole('heading', { name }).isVisible());
    }
    const clip = await features.evaluate(section => {
      const rect = section.getBoundingClientRect();
      const pad = Math.min(rect.x, 32);
      return { x: rect.x - pad, y: scrollY + rect.y - pad, width: rect.width + 2 * pad, height: rect.height + 2 * pad };
    });
    await page.screenshot({ path: `.impeccable/review/features-${width}.png`, fullPage: true, clip });
    assert.deepEqual(errors, []);
    assert.deepEqual(external, [], 'Static pages must not request third-party assets');
    await context.close();
  }
  console.log(`Company pages: desktop/mobile delivery, accessibility, keyboard navigation and local-only assets passed under ${base || '/'}.`);
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
