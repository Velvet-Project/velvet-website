import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';

const docs = (await readdir('dist/docs', { recursive: true }))
  .filter(path => /(^|\/)index\.html$/.test(path))
  .map(path => 'docs/' + path.slice(0, -'index.html'.length));
const index = JSON.parse(await readFile('dist/pagefind/pagefind-entry.json', 'utf8'));
assert.equal(index.languages.en.page_count, docs.length, 'Index only the manual');

export async function checkDocs(page, home, width, waitForReveal, release) {
  const base = new URL(home).pathname;
  const mobile = await page.evaluate(() => matchMedia('(width < 50em)').matches);
  await page.goto(home + 'help/');
  await waitForReveal();
  const manual = page.getByRole('link', { name: 'Search the full documentation' });
  await manual.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL(home + 'docs/');
  const motion = await page.evaluate(() => matchMedia('(prefers-reduced-motion: no-preference)').matches);
  assert.equal(await waitForReveal(), motion, 'Respect reduced motion when opening the manual');
  await page.evaluate(() => document.fonts.ready);
  const start = page.getByRole('navigation', { name: 'Get started' });
  assert.ok(await start.getByRole('link', { name: /Connect to a server/ }).isVisible());
  assert.ok(await start.getByRole('link', { name: /Install Velvet Server/ }).isVisible());
  await page.screenshot({ path: `.impeccable/review/docs-${width}.png`, fullPage: true });

  const search = page.getByRole('button', { name: 'Search', exact: true });
  await page.locator('button[data-open-modal]:enabled').waitFor();
  if (mobile) await search.click();
  else await page.keyboard.press('Control+k');
  const dialog = page.getByRole('dialog', { name: 'Search' });
  const requests = [];
  const recordRequest = request => requests.push(request.url(), request.postData() || '');
  page.on('request', recordRequest);
  await dialog.locator('input[type="text"], input[type="search"]').first().fill('Discreet mode');
  const result = dialog.locator(`a[href^="${base}docs/privacy/"]`).first();
  await result.waitFor({ timeout: 10000 });
  page.off('request', recordRequest);
  assert.ok(requests.every(value => !/discreet/i.test(value)), 'Search terms stay in the browser');
  await result.click();
  await page.waitForURL(home + 'docs/privacy/**');
  await waitForReveal();
  assert.ok(await page.getByRole('heading', { name: 'Privacy in Velvet Web', level: 1 }).isVisible());
  if (mobile) await page.locator('button[popovertarget="starlight__sidebar"]').click();
  await page.locator(`#starlight__sidebar a[href="${base}docs/install/"]`).click();
  await page.waitForURL(home + 'docs/install/');
  await waitForReveal();
  const instructions = await page.locator('main').innerText();
  assert.doesNotMatch(instructions, /git clone|curl |download|\.sh\b|smoke\.mjs|raw\.githubusercontent\.com/i);
  assert.equal(await page.locator('main a[download]').count(), 0);
  assert.doesNotMatch(instructions, /python|start\.py|VELVET_PROXY_NETWORK|openssl rand|ghcr\.io/i);
  assert.equal(await page.locator('main .sl-steps > li').count(), 4);
  assert.equal(await page.locator('main details[open]').count(), 0);
  assert.match(instructions, /http:\/\/127\.0\.0\.1:13000/);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `.impeccable/review/docs-install-${width}.png` });

  // Exercise copy without touching the system clipboard.
  const mockClipboard = () => page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async text => { window.copiedCode = text; } },
    });
  });
  const copiedCode = async button => {
    await page.evaluate(() => { window.copiedCode = null; });
    await button.click();
    return page.evaluate(() => window.copiedCode);
  };
  const copyBlock = async label => {
    const toggle = page.locator('main').getByText(label, { exact: true }).and(page.locator('summary'));
    const button = page.getByRole('button', { name: 'Copy ' + label, exact: true });
    const copy = await copiedCode(button);
    const details = toggle.locator('..');
    assert.equal(await details.getAttribute('open'), null);
    await toggle.press('Enter');
    assert.ok(await details.locator('pre').isVisible());
    assert.equal(copy, await details.locator('pre').textContent());
    await toggle.press('Space');
    assert.ok(await details.locator('pre').isHidden());
    return copy;
  };
  await mockClipboard();
  assert.equal(await copiedCode(page.locator('main button[data-code^="docker compose"]')), 'docker compose up -d');
  const settings = await copyBlock('OpenSSL commands');
  assert.ok(settings.includes('VELVET_PUBLIC_URL=http://127.0.0.1:13000'));
  assert.ok(settings.includes('ln "$tmp" .env'));
  assert.ok(settings.split('\n').includes('VELVET_VERSION=' + release));
  assert.match(settings, /^VELVET_ADMIN_USERNAME=admin$/m);
  assert.match(settings, /^VELVET_ADMIN_PASSWORD=''$/m);
  const generated = [...settings.matchAll(/^VELVET_(\w+)=\$\(openssl rand -(hex|base64) (32|64)\)$/gm)];
  assert.equal(new Set(generated.map(([, name]) => name)).size, 10);
  for (const [, name, format, bytes] of generated) {
    assert.equal(format, name.endsWith('_KEY') ? 'base64' : 'hex');
    assert.equal(bytes, name === 'WEB_SESSION_SECRET' ? '64' : '32');
  }
  const local = await copyBlock('compose.yaml');
  assert.match(local, /127\.0\.0\.1:13000:3000/);
  assert.ok(local.includes('VELVET_WEB_BEHIND_PROXY:-false'));
  assert.doesNotMatch(local, /VELVET_PROXY_NETWORK/);
  await page.getByRole('link', { name: 'Access from another device', exact: true }).click();
  await page.waitForURL(home + 'docs/advanced-setup/#connect-your-proxy');
  await waitForReveal();
  await mockClipboard();
  const docker = await copyBlock('compose.yaml');
  assert.doesNotMatch(docker, /ports:/);
  assert.match(docker, /VELVET_PROXY_NETWORK/);
  assert.match(await copyBlock('compose.gpu.yaml'), /^services:\n  velvet-server:\n    devices:/);
  assert.match(await page.locator('main').innerText(), /verify-full/);
  for (const yaml of [local, docker]) {
    assert.doesNotMatch(yaml, /smoke\.mjs|\.sh\b|\.\/compose/);
    for (const key of ['ADMIN_PASSWORD', 'POSTGRES_PASSWORD', 'BOOTSTRAP_DEVICE_TOKEN', 'DEVICE_TOKEN_SECRET',
      'WEB_SESSION_SECRET', 'METADATA_CREDENTIAL_KEY', 'WEB_ENCRYPTION_KEY']) assert.ok(yaml.includes('VELVET_' + key + ':?}'), key);
    for (const key of ['DEVICE_CREDENTIAL_KEY', 'PROTOCOL_SERVICE_TOKEN', 'BACKUP_ENCRYPTION_KEY', 'USER_DATA_KEY'])
      assert.ok(yaml.includes('VELVET_' + key + ':-}'), key);
    for (const [, key] of generated) assert.ok(yaml.includes('VELVET_' + key + ':'), key);
  }

  for (const route of docs) {
    await page.goto(home + route);
    await page.evaluate(() => document.fonts.ready);
    const context = `${width} ${route}`;
    assert.equal(await page.locator('main[data-pagefind-body] h1').count(), 1, context);
    if (route === 'docs/verticals/') {
      assert.ok(await page.locator('main').getByText('Play verticals', { exact: true }).first().isVisible());
      assert.ok(await page.locator(`#starlight__sidebar a[href="${base}docs/verticals/"][aria-current="page"]`).count());
    }
    assert.equal(await page.locator('meta[name="referrer"]').getAttribute('content'), 'no-referrer');
    assert.equal(await page.locator('a.docs-title').getAttribute('href'), base + 'docs/');
    assert.equal(await page.getByRole('link', { name: 'Quick help', exact: true }).getAttribute('href'), base + 'help/');
    await page.locator('main .setup-block details').evaluateAll(items => {
      for (const item of items) item.open = true;
    });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, context);
    const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    assert.deepEqual(audit.violations.map(item => ({ id: item.id, nodes: item.nodes.map(n => n.target) })), [], context);
  }
}
