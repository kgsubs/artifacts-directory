// Smoke test for template.html with a fake window.claude (tests/stub.js).
// Run: npm install && npx playwright install chromium && npm test
// Optional: CHROME_PATH=/path/to/chromium to use an existing browser.
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
let fails = 0;
function ok(cond, name) { console.log((cond ? 'PASS ' : 'FAIL ') + name); if (!cond) fails++; }

async function openPage(browser, scheme) {
  const ctx = await browser.newContext({ colorScheme: scheme, viewport: { width: 1000, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript({ path: path.join(root, 'tests', 'stub.js') });
  await page.goto('file://' + path.join(root, 'template.html'));
  await page.waitForSelector('section h2');
  return { page, errors, ctx };
}
const heads = (page) => page.$$eval('section h2', (a) => a.map((x) => x.textContent.trim()));
const titles = (page, sec) => page.$$eval('section', (ss, s) => { const x = ss.find((y) => y.querySelector('h2').textContent.trim().startsWith(s)); return x ? Array.from(x.querySelectorAll('.ttl')).map((t) => t.textContent) : []; }, sec);

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const { page, errors } = await openPage(browser, 'light');

  ok(errors.length === 0, 'no page errors on load');
  ok(await page.$eval('#cmodal', (e) => e.hidden && getComputedStyle(e).display === 'none'), 'category modal hidden on load');
  ok((await page.title()) === 'Artifacts Directory', 'page title is Artifacts Directory');
  ok((await page.textContent('h1')) === 'Artifacts Directory', 'heading is Artifacts Directory');
  const h = await heads(page);
  ok(h.length === 5 && /^DEVELOPMENT \(1\)/.test(h[0]) && /^WEBSITE \(1\)/.test(h[3]) && /^UNCATEGORIZED \(1\)/.test(h[4]), 'rows render under uppercase headings with counts: ' + h.join(' | '));
  ok((await titles(page, 'UNCATEGORIZED')).join() === 'Odd one', 'row with unknown heading shows under Uncategorized');

  // tabs
  await page.click('#t-yours');
  ok((await page.$$eval('.ttl', (a) => a.length)) === 4, 'Yours tab hides shared rows and tools');
  await page.click('#t-shared');
  ok((await page.$$eval('.ttl', (a) => a.map((x) => x.textContent))).join() === 'Shared deck', 'Shared tab shows shared rows');
  await page.click('#t-all');

  // search
  await page.click('#sbtn');
  ok(await page.$eval('#sbox', (e) => !e.hidden), 'search box opens on click');
  await page.fill('#q', 'zebra');
  ok((await page.$$eval('.ttl', (a) => a.length)) === 1, 'search filters rows');
  await page.fill('#q', 'nomatch-xyz');
  ok((await page.textContent('.empty')).includes('Nothing matches'), 'search with no match shows empty text');
  await page.click('#sbtn');
  ok((await page.$$eval('.ttl', (a) => a.length)) === 6, 'closing search clears it');

  // category filter
  await page.click('#fbtn');
  ok(await page.$eval('#fmenu', (e) => !e.hidden), 'filter button opens its menu');
  await page.click('#fmenu button:has-text("Website")');
  ok((await heads(page)).length === 1, 'category filter shows one section');
  await page.click('#fbtn'); await page.click('#fmenu button:has-text("All categories")');

  // sort
  await page.click('#obtn');
  ok(await page.$eval('#omenu', (e) => !e.hidden), 'sort button opens its menu');
  await page.click('#omenu button:has-text("Name Z to A")');
  ok((await titles(page, 'OPERATIONS')).join() === 'Team wiki,Launch plan', 'sort name Z to A inside a section (tools first)');
  await page.click('#obtn'); await page.click('#omenu button:has-text("Name A to Z")');
  ok((await titles(page, 'OPERATIONS')).join() === 'Team wiki,Launch plan', 'sort name A to Z');
  await page.click('#obtn'); await page.click('#omenu button:has-text("Date oldest first")');
  await page.click('#obtn'); await page.click('#omenu button:has-text("Date newest first")');
  ok(true, 'date sorts selectable');

  // author filter
  await page.click('#abtn');
  ok(await page.$eval('#amenu', (e) => !e.hidden), 'author button opens its menu');
  const authors = await page.$$eval('#amenu button', (a) => a.map((x) => x.textContent));
  ok(authors.includes('Sam') && authors.includes('Test Person'), 'author menu lists by-names and the signed-in person: ' + authors.join(', '));
  await page.click('#amenu button:has-text("Sam")');
  ok((await page.$$eval('.ttl', (a) => a.map((x) => x.textContent))).join() === 'Shared deck', 'author filter works');
  await page.click('#abtn'); await page.click('#amenu button:has-text("All authors")');

  // toggle all
  await page.click('#tbtn');
  ok((await page.$$eval('section ul', (a) => a.every((u) => u.hidden))) === true, 'toggle-all collapses every section');
  await page.click('#tbtn');
  ok((await page.$$eval('section ul', (a) => a.every((u) => !u.hidden))) === true, 'toggle-all expands every section');
  await page.click('section h2 button');
  ok((await page.$eval('section ul', (u) => u.hidden)) === true, 'section twirl hides its rows');
  await page.click('section h2 button');

  // Move to
  await page.click('li:has-text("Zebra script") .mv');
  ok(await page.$('.mmenu') !== null, 'Move to opens its menu');
  await page.click('.mmenu button:has-text("Security")');
  ok((await titles(page, 'SECURITY')).join() === 'Zebra script', 'Move to moves the row');
  ok(await page.evaluate(() => window.__db.items.a3.movedByUser === true && window.__db.items.a3.heading === 'Security'), 'move saved movedByUser and heading');

  // alphabetical order everywhere
  const alpha = (a) => { const b = a.filter((x) => x.toLowerCase() !== 'uncategorized'); return b.every((x, i) => i === 0 || b[i - 1].toLowerCase() <= x.toLowerCase()) && a[a.length - 1].toLowerCase() === 'uncategorized'; };
  await page.click('#fbtn');
  const fm = await page.$$eval('#fmenu button', (a) => a.map((x) => x.textContent).slice(1));
  ok(alpha(fm), 'filter menu A to Z, Uncategorized last: ' + fm.join(', '));
  await page.click('#fbtn');
  await page.click('li:has-text("Site audit") .mv');
  const mm = await page.$$eval('.mmenu button', (a) => a.map((x) => x.textContent));
  ok(alpha(mm), 'Move to menu A to Z, Uncategorized last: ' + mm.join(', '));
  await page.keyboard.press('Escape');

  // gear editor
  await page.click('#cbtn');
  ok(await page.$eval('#cmodal', (e) => !e.hidden), 'gear opens the category modal');
  ok(await page.$('#cmlist li:last-child .cmb:has-text("Delete")') === null, 'Uncategorized has no Delete button');
  await page.fill('#cmnew', 'Research'); await page.click('#cmaddbtn');
  await page.waitForFunction(() => window.__db.settings.categories.names.includes('Research'));
  ok(true, 'add category saved');
  const cn = await page.$$eval('#cmlist input', (a) => a.map((x) => x.value));
  ok(cn.includes('Research') && alpha(cn), 'new category slots in alphabetically in the editor: ' + cn.join(', '));
  await page.fill('#cmnew', 'research'); await page.click('#cmaddbtn');
  ok((await page.textContent('#cmnote')).includes('already exists'), 'duplicate name refused');
  // rename Research -> Studies
  const idx = (await page.$$eval('#cmlist input', (a) => a.map((x) => x.value))).indexOf('Research');
  await page.fill('#cmname' + idx, 'Studies');
  await page.click('#cmlist li:nth-child(' + (idx + 1) + ') .cmb:has-text("Save")');
  await page.waitForFunction(() => window.__db.settings.categories.names.includes('Studies'));
  ok(true, 'rename category saved');
  // rename a populated one: Security -> Safety, rows follow
  const si = (await page.$$eval('#cmlist input', (a) => a.map((x) => x.value))).indexOf('Security');
  await page.fill('#cmname' + si, 'Safety');
  await page.click('#cmlist li:nth-child(' + (si + 1) + ') .cmb:has-text("Save")');
  await page.waitForFunction(() => window.__db.items.a3.heading === 'Safety');
  ok(await page.evaluate(() => window.__db.items.a3.movedByUser === true), 'renaming keeps movedByUser and moves rows');
  // delete Safety, moving to Uncategorized
  const di = (await page.$$eval('#cmlist input', (a) => a.map((x) => x.value))).indexOf('Safety');
  await page.click('#cmlist li:nth-child(' + (di + 1) + ') .cmb:has-text("Delete")');
  ok(await page.$('.cmdel') !== null, 'delete asks where to move the items');
  await page.click('.cmdel .cmb:has-text("Move and delete")');
  await page.waitForFunction(() => !window.__db.settings.categories.names.includes('Safety'));
  ok(await page.evaluate(() => window.__db.items.a3.heading === 'Uncategorized'), 'delete moves rows to Uncategorized');
  ok((await page.evaluate(() => window.__db.settings.categories.names.slice(-1)[0])) === 'Uncategorized', 'Uncategorized stays last');
  // rename Uncategorized stays protected
  const ui = (await page.$$eval('#cmlist input', (a) => a.map((x) => x.value))).indexOf('Uncategorized');
  ok(await page.$('#cmlist li:nth-child(' + (ui + 1) + ') .cmb:has-text("Delete")') === null, 'Uncategorized still cannot be deleted');
  await page.keyboard.press('Escape');
  ok(await page.$eval('#cmodal', (e) => e.hidden), 'Escape closes the modal');
  await page.click('#cbtn'); await page.click('#cmclose');
  ok(await page.$eval('#cmodal', (e) => e.hidden), 'Close button closes the modal');

  ok(errors.length === 0, 'no page errors after all actions' + (errors.length ? ': ' + errors.join('; ') : ''));

  // themes
  for (const scheme of ['light', 'dark']) {
    const t = await openPage(browser, scheme);
    const bg = await t.page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const expect = scheme === 'dark' ? 'rgb(38, 38, 36)' : 'rgb(250, 249, 247)';
    ok(bg === expect && t.errors.length === 0, scheme + ' theme renders (' + bg + ')');
    await t.ctx.close();
  }

  await browser.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
