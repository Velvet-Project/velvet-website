import { createServer } from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { resolve, join, extname } from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { checkDocs } from './check-docs-browser.mjs';

const root = resolve('dist');
const project = 'https://github.com/Velvet-Project/velvet';
const guides = ['getting-started', 'playback', 'sync', 'report-a-problem', 'install', 'library', 'stash', 'backups'];
const helpRoutes = guides.map(slug => `help/${slug}/`);
const base = `/${(process.env.BASE_PATH || '').replace(/^\/+|\/+$/g, '')}`.replace(/\/$/, '');
const types = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.json': 'application/json', '.wasm': 'application/wasm' };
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
      // The load event can fire before the navigation transition starts.
      window.addEventListener('pagereveal', async event => {
        await event.viewTransition?.finished;
        window.hadTransition = Boolean(event.viewTransition);
      }, { once: true });
    });
    const waitForReveal = async () => {
      await page.waitForFunction(() => typeof window.hadTransition === 'boolean');
      return page.evaluate(() => window.hadTransition);
    };
    await page.emulateMedia({ colorScheme: [1440, 390].includes(width) ? 'dark' : 'light' });
    const errors = [];
    const external = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    page.on('request', request => { if (!request.url().startsWith(origin) && !request.url().startsWith('data:')) external.push(request.url()); });
    const primary = page.getByRole('navigation', { name: 'Primary', exact: true });
    const footer = page.getByRole('navigation', { name: 'Footer', exact: true });
    const home = `${origin}${base}/`;
    let release;
    for (const route of ['', 'native-apps/', 'help/', ...helpRoutes, 'privacy/', 'terms/', 'contact/', 'credits/', '404.html']) {
      await page.goto(`${home}${route}`);
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator('h1').count(), 1);
      assert.equal(await page.locator('main').count(), 1);
      assert.equal(await page.locator('html').getAttribute('lang'), 'en');
      assert.equal(await page.locator('meta[name="referrer"]').getAttribute('content'), 'no-referrer');
      assert.equal(await page.locator('a[href^="mailto:"]').count(), 0, 'Only verified email contacts may be advertised');
      assert.equal(await page.locator('script').count(), 0, 'Company pages need no client scripts');
      const copy = await page.locator('main').textContent();
      if (['', 'help/', 'privacy/'].includes(route)) {
        assert.ok(await page.locator(`main a[href="${base}/#privacy"]`).isVisible());
      }
      if (route === 'help/stash/') {
        assert.equal(await page.getByRole('link', { name: 'Stash contributors' }).getAttribute('href'),
          'https://github.com/stashapp/stash');
        assert.equal(await page.getByRole('link', { name: 'contact Velvet Project' }).getAttribute('href'),
          `${base}/contact/`);
      }
      if (!['help/backups/', 'help/stash/'].includes(route)) {
        assert.doesNotMatch(copy, /\bv\d+\.\d+\.\d+/, `${route}: keep version numbers in technical instructions`);
      }
      for (const nav of [primary, footer]) {
        for (const [name, path] of [['Features', '#features'], ['Native Apps', 'native-apps/'], ['Help', 'help/']]) {
          const link = nav.getByRole('link', { name, exact: true });
          assert.equal(await link.getAttribute('href'), `${base}/${path}`);
          assert.ok(await link.isVisible());
        }
      }
      const rows = await primary.locator('a').evaluateAll(links => links.map(a => a.offsetTop));
      assert.equal(new Set(rows).size, 1, `${width} ${route}: primary links should fit on one line`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${width} ${route}: overflow`);
      const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      assert.deepEqual(audit.violations.map(item => ({ id: item.id, nodes: item.nodes.map(node => node.target) })), [], `${width} ${route}: accessibility`);
      if (route === 'native-apps/') {
        assert.ok(await page.getByText('Coming soon', { exact: true }).isVisible());
        assert.match(await page.locator('main .lede').textContent(), /access to a Velvet Server/);
        assert.ok(await page.getByRole('heading', { name: 'Use Velvet Web today' }).isVisible());
        assert.equal(await page.getByRole('link', { name: 'Installation guide' }).getAttribute('href'),
          `${base}/docs/install/`);
        assert.equal(await page.locator('a[download], a[href*="apps.apple.com"], a[href*="play.google.com"]').count(), 0);
        await page.locator('figure img').evaluate(img => img.decode());
        await page.screenshot({ path: `.impeccable/review/native-apps-${width}.png`, fullPage: true });
      }
      if (route === 'contact/') {
        assert.ok(await page.locator(`main a[href="${base}/help/"]`).isVisible());
        for (const path of ['issues/new/choose', 'security/policy', 'security/advisories/new']) {
          assert.ok(await page.locator(`main a[href="${project}/${path}"]`).isVisible(), path);
        }
      }
      if (route === 'help/') {
        assert.equal(await primary.locator('[aria-current="page"]').textContent(), 'Help');
        assert.ok(await page.locator(`main a[href="${project}/releases/tag/${release}"]`).isVisible());
        for (const path of helpRoutes) assert.ok(await page.locator(`main a[href="${base}/${path}"]`).isVisible(), path);
        await page.screenshot({ path: `.impeccable/review/help-${width}.png`, fullPage: true });
      }
      if (helpRoutes.includes(route)) {
        assert.equal(await primary.locator('[aria-current="location"]').textContent(), 'Help');
        assert.doesNotMatch(await page.locator('article .back').textContent(), /\bv\d+\./);
        if (route === 'help/install/') {
          assert.match(copy, /compose\.yaml/);
          assert.doesNotMatch(copy, /download|\.sh\b|VELVET_VERSION|openssl rand|docker compose up/i);
          assert.equal(await page.getByRole('link', { name: 'advanced setup' }).getAttribute('href'), base + '/docs/advanced-setup/');
        }
        assert.equal(await page.getByRole('link', { name: 'Read the full guide in Velvet Docs' }).getAttribute('href'),
          base + '/' + route.replace('help/', 'docs/'));
        const current = page.getByRole('navigation', { name: 'Help guides' }).locator('[aria-current="page"]');
        assert.equal(await current.getAttribute('href'), `${base}/${route}`);
        assert.equal(await current.textContent(), await page.locator('article h1').textContent());
        assert.ok(await page.locator(`article footer a[href^="${project}/blob/${release}/"]`).isVisible());
        if (route === 'help/library/') await page.screenshot({ path: `.impeccable/review/library-guide-${width}.png`, fullPage: true });
      }
      if (route === '') {
        const notes = page.getByRole('link', { name: 'Release notes', exact: true });
        const url = await notes.getAttribute('href');
        release = url.split('/').pop();
        assert.match(release, /^v\d+\.\d+\.\d+(-beta\.\d+)?$/);
        assert.equal(url, `${project}/releases/tag/${release}`);
        assert.equal((copy.match(/Public beta/gi) || []).length, release.includes('-beta.') ? 1 : 0);
        assert.equal(await page.getByRole('link', { name: 'Install Velvet' }).getAttribute('href'),
          `${base}/docs/install/`);
        assert.equal(await page.getByRole('link', { name: 'Get help' }).getAttribute('href'), `${base}/help/`);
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
          await image.hover();
          assert.equal(await image.evaluate(img => getComputedStyle(img).cursor), 'pointer');
          assert.ok(await image.evaluate(img => Math.abs(img.clientWidth / img.clientHeight - img.naturalWidth / img.naturalHeight) < .01),
            `${width}: ${name} screenshot is stretched`);
          assert.ok((await page.locator('.library:visible a.stage').getAttribute('href')).includes(`velvet-web-${name}-desktop`));
        }
        await page.mouse.click(1, 1);
        await page.evaluate(() => Promise.all(document.getAnimations()
          .filter(animation => animation.timeline === document.timeline)
          .map(animation => animation.finished.catch(() => {}))));
        // Before the walkthrough scrolls into view, its frame is at maximum displacement.
        const captionGap = await page.locator('#walkthrough-caption').evaluate(caption =>
          caption.getBoundingClientRect().top - caption.previousElementSibling.getBoundingClientRect().bottom);
        assert.ok(captionGap >= 8, `${width}: walkthrough caption gap is ${captionGap}px`);
        await page.screenshot({ path: `.impeccable/review/company-${width}.png`, fullPage: true });
        const media = await page.locator('video#walkthrough').evaluate(async video => {
          const poster = new Image();
          poster.src = video.poster;
          await poster.decode();
          const onDemand = video.controls && video.muted && video.playsInline && !video.autoplay && video.preload === 'none';
          await video.play();
          video.pause();
          return {
            onDemand, duration: video.duration,
            size: [video.videoWidth, video.videoHeight],
            posterSize: [poster.naturalWidth, poster.naturalHeight],
          };
        });
        assert.ok(media.onDemand);
        assert.deepEqual(media.size, [1280, 720]);
        assert.deepEqual(media.posterSize, media.size);
        assert.ok((await page.locator('#walkthrough-caption').textContent()).includes(`${Math.round(media.duration)} seconds, silent`));
      }
    }
    await page.goto(home);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.textContent.trim()), 'Skip to content');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'content');
    await page.getByRole('link', { name: 'How privacy works' }).focus();
    await page.keyboard.press('Enter');
    await page.waitForURL(`${home}#privacy`);
    await page.locator('#privacy:focus').waitFor();
    const privacy = page.getByRole('region', { name: 'Privacy in Velvet' });
    const questions = privacy.locator('summary');
    assert.ok(await privacy.getByText('Discreet mode', { exact: true }).isVisible());
    await page.keyboard.press('Tab');
    assert.ok(await questions.first().evaluate(el => el === document.activeElement));
    await page.keyboard.press('Enter');
    assert.equal(await privacy.getByText('Discreet mode', { exact: true }).isVisible(), false);
    for (const summary of await questions.all()) {
      await summary.focus();
      await page.keyboard.press('Space');
      assert.ok(await summary.evaluate(el => el.parentElement.open));
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
    for (const path of ['sync', 'getting-started', 'report-a-problem']) {
      assert.ok(await privacy.locator(`a[href="${base}/help/${path}/"]`).isVisible());
    }
    const expanded = await new AxeBuilder({ page }).include('.library-privacy')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    assert.deepEqual(expanded.violations.map(item => item.id), [], `${width}: privacy controls`);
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

    await primary.getByRole('link', { name: 'Help', exact: true }).focus();
    await page.keyboard.press('Enter');
    await page.waitForURL(`${home}help/`);
    await waitForReveal();
    await page.getByRole('link', { name: /^Add and scan folders/ }).focus();
    await page.keyboard.press('Enter');
    await page.waitForURL(`${home}help/library/`);
    await waitForReveal();
    await page.getByRole('link', { name: 'All guides' }).click();
    await page.waitForURL(`${home}help/`);
    await waitForReveal();
    await page.getByRole('link', { name: /^Find and play a video/ }).click();
    await page.waitForURL(`${home}help/playback/`);
    await waitForReveal();
    await page.getByRole('link', { name: /Watch the .*walkthrough/ }).focus();
    await page.keyboard.press('Enter');
    await page.waitForURL(`${home}#walkthrough`);
    await waitForReveal();
    const walkthrough = page.locator('video#walkthrough:focus');
    await walkthrough.waitFor();
    assert.ok(await walkthrough.evaluate(video => video.paused && video.getBoundingClientRect().top < innerHeight));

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
    assert.equal(await features.getByRole('link', { name: 'Watch Verticals' }).getAttribute('href'),
      `${base}/docs/verticals/`);
    assert.equal(await features.getByRole('link', { name: 'Protect your catalog' }).getAttribute('href'),
      `${base}/help/backups/`);
    for (const name of ['Velvet Server', 'Velvet Web']) {
      assert.ok(await features.getByRole('heading', { name }).isVisible());
    }
    const clip = await features.evaluate(section => {
      const rect = section.getBoundingClientRect();
      const pad = Math.min(rect.x, 32);
      return { x: rect.x - pad, y: scrollY + rect.y - pad, width: rect.width + 2 * pad, height: rect.height + 2 * pad };
    });
    await page.screenshot({ path: `.impeccable/review/features-${width}.png`, fullPage: true, clip });
    await checkDocs(page, home, width, waitForReveal, release);
    assert.deepEqual(errors, []);
    assert.deepEqual(external, [], 'Static pages must not request third-party assets');
    await context.close();
  }
  console.log(`Company pages and docs: desktop/mobile delivery, search, accessibility, keyboard navigation and local-only assets passed under ${base || '/'}.`);
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
