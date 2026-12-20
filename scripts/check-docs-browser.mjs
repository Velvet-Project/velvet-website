import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';

const docs = (await readdir('dist/docs', { recursive: true }))
  .filter(path => /(^|\/)index\.html$/.test(path))
  .map(path => 'docs/' + path.slice(0, -'index.html'.length));
const index = JSON.parse(await readFile('dist/pagefind/pagefind-entry.json', 'utf8'));
assert.equal(index.languages.en.page_count, docs.length, 'Index only the manual');

export async function checkDocs(page, home, width, waitForReveal) {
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
  assert.doesNotMatch(instructions, /\bgit (clone|pull|switch)\b/i);
  assert.match(instructions, /sh generate-secrets\.sh \./);
  assert.match(instructions, /docker compose up -d --wait/);
  assert.ok(instructions.includes('smoke.mjs'));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `.impeccable/review/docs-install-${width}.png` });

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
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, context);
    const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    assert.deepEqual(audit.violations.map(item => ({ id: item.id, nodes: item.nodes.map(n => n.target) })), [], context);
  }
}
