// Smoke test for template.html with a fake window.claude (tests/stub.js).
// Run: npm install && npx playwright install chromium && npm test
// Optional: CHROME_PATH=/path/to/chromium to use an existing browser.
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
let fails = 0;
function ok(cond, name) { console.log((cond ? 'PASS ' : 'FAIL ') + name); if (!cond) fails++; }

async function openPage(browser, scheme, opts, width) {
  const ctx = await browser.newContext({ colorScheme: scheme, viewport: { width: width || 1000, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((o) => { window.__stubOpts = o; }, opts || {});
  await page.addInitScript({ path: path.join(root, 'tests', 'stub.js') });
  await page.goto('file://' + path.join(root, 'template.html'));
  let rows = true;
  if (!(opts && opts.noRows)) rows = await page.waitForSelector('section h2', { timeout: 4000 }).then(() => true, () => false);
  else await page.waitForTimeout(700);
  return { page, errors, ctx, rows };
}
const heads = (page) => page.$$eval('section h2', (a) => a.map((x) => x.textContent.trim()));
const titles = (page, sec) => page.$$eval('section', (ss, s) => { const x = ss.find((y) => y.querySelector('h2').textContent.trim().startsWith(s)); return x ? Array.from(x.querySelectorAll('.ttl')).map((t) => t.textContent) : []; }, sec);

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  const { page, errors, rows } = await openPage(browser, 'light');
  ok(rows, 'rows render on load');
  if (!rows) { await browser.close(); console.log(fails + ' FAILED'); process.exit(1); }

  ok(errors.length === 0, 'no page errors on load');
  ok(await page.$eval('#cmodal', (e) => e.hidden && getComputedStyle(e).display === 'none'), 'category modal hidden on load');
  ok((await page.title()) === 'Artifacts Directory', 'page title is Artifacts Directory');
  ok((await page.textContent('h1')) === 'Artifacts Directory', 'heading is Artifacts Directory');
  const h = await heads(page);
  ok(h.length === 5 && /^WEBSITE \(1\)/.test(h[0]) && /^DEVELOPMENT \(1\)/.test(h[2]) && /^UNCATEGORIZED \(1\)/.test(h[4]), 'rows render under uppercase headings with counts: ' + h.join(' | '));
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
  ok(await page.evaluate(() => document.activeElement.closest('#fmenu') !== null), 'focus moves into the category filter menu');
  await page.keyboard.press('ArrowDown');
  ok(await page.evaluate(() => document.activeElement.textContent === 'Website'), 'ArrowDown moves between filter menu items');
  await page.keyboard.press('ArrowUp');
  ok(await page.evaluate(() => document.activeElement.textContent === 'All categories'), 'ArrowUp moves up in the filter menu');
  await page.click('#fmenu button:has-text("Website")');
  ok((await heads(page)).length === 1, 'category filter shows one section');
  await page.click('#fbtn'); await page.click('#fmenu button:has-text("All categories")');

  // sort
  await page.click('#obtn');
  ok(await page.$eval('#omenu', (e) => !e.hidden), 'sort button opens its menu');
  await page.keyboard.press('ArrowDown');
  ok(await page.evaluate(() => document.activeElement.closest('#omenu') !== null && document.activeElement.textContent !== 'Date newest first'), 'arrows move in the sort menu');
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
  await page.keyboard.press('ArrowDown');
  ok(await page.evaluate(() => document.activeElement.closest('#amenu') !== null), 'arrows move in the author menu');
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
  ok(await page.evaluate(() => !!document.activeElement.closest('.mmenu')), 'focus moves into the Move to menu');
  await page.keyboard.press('ArrowDown');
  ok(await page.evaluate(() => document.activeElement.textContent === 'Marketing'), 'ArrowDown moves between Move to items');
  await page.keyboard.press('ArrowUp');
  ok(await page.evaluate(() => document.activeElement.textContent === 'Website'), 'ArrowUp moves back');
  await page.click('.mmenu button:has-text("Security")');
  await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.activeElement.classList.contains('mv') && /Zebra script/.test(document.activeElement.getAttribute('aria-label'))), 'focus returns to the row menu button after Move to');
  ok((await titles(page, 'SECURITY')).join() === 'Zebra script', 'Move to moves the row');
  ok(await page.evaluate(() => window.__db.items.a3.movedByUser === true && window.__db.items.a3.heading === 'Security'), 'move saved movedByUser and heading');

  // order follows the stored order everywhere, Uncategorized last
  const STORED = 'Website,Marketing,Security,Development,Operations,Uncategorized';
  await page.click('#fbtn');
  const fm = await page.$$eval('#fmenu button', (x) => x.map((y) => y.textContent).slice(1));
  ok(fm.join() === STORED, 'filter menu follows stored order: ' + fm.join(', '));
  await page.click('#fbtn');
  await page.click('li:has-text("Site audit") .mv');
  const mm = await page.$$eval('.mmenu button', (x) => x.map((y) => y.textContent));
  ok(mm.join() === STORED, 'Move to menu follows stored order: ' + mm.join(', '));
  await page.keyboard.press('Escape');

  // gear editor
  await page.click('#cbtn');
  ok(await page.$eval('#cmodal', (e) => !e.hidden), 'gear opens the category modal');
  ok(await page.$('#cmlist li:last-child .cmb:has-text("Delete")') === null, 'Uncategorized has no Delete button');
  await page.fill('#cmnew', 'Research'); await page.click('#cmaddbtn');
  await page.waitForFunction(() => window.__db.settings.categories.names.includes('Research'));
  ok(true, 'add category saved');
  const cn = async () => page.$$eval('#cmlist input', (x) => x.map((y) => y.value));
  ok((await cn()).join() === 'Website,Marketing,Security,Development,Operations,Research,Uncategorized', 'new category added at the end, before Uncategorized: ' + (await cn()).join(', '));
  ok((await page.$$eval('#cmlist li:last-child .cmh', (x) => x.length)) === 0, 'Uncategorized has no drag handle');
  ok((await page.$$eval('#cmlist .cmh', (x) => x.length)) === 6, 'every other category has a drag handle');
  await page.fill('#cmnew', 'research'); await page.click('#cmaddbtn');
  ok((await page.textContent('#cmnote')).includes('already exists'), 'duplicate name refused');
  for (const bad of ['All categories', 'all AUTHORS']) {
    await page.fill('#cmnew', bad); await page.click('#cmaddbtn');
    ok((await page.textContent('#cmnote')).includes('reserved') && !(await page.evaluate(() => window.__db.settings.categories.names.some((n) => /^all (categories|authors)$/i.test(n)))), 'category named "' + bad + '" is rejected');
  }
  await page.fill('#cmnew', '');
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
  // reorder: keyboard
  const names = () => page.evaluate(() => window.__db.settings.categories.names.join());
  const before = (await names()).split(',');
  const i0 = before.indexOf('Operations');
  await page.focus('#cmlist li[data-cat="Operations"] .cmh');
  await page.keyboard.press('Alt+ArrowUp');
  await page.waitForFunction((o) => window.__db.settings.categories.names.join() !== o, before.join());
  const after = (await names()).split(',');
  ok(after.indexOf('Operations') === i0 - 1 && after[after.length - 1] === 'Uncategorized', 'Alt+ArrowUp moves a category up and saves: ' + after.join(', '));
  ok((await page.textContent('#cmnote')).includes('Moved Operations'), 'move is announced in the status line');
  ok((await page.evaluate(() => document.activeElement.className)) === 'cmh', 'focus stays on the moved handle');
  await page.keyboard.press('Alt+ArrowDown');
  await page.waitForFunction((o) => window.__db.settings.categories.names.join() === o, before.join());
  ok(true, 'Alt+ArrowDown moves it back');
  // reorder: drag
  await page.dragAndDrop('#cmlist li[data-cat="Operations"] .cmh', '#cmlist li[data-cat="Website"]');
  await page.waitForFunction(() => window.__db.settings.categories.names[0] === 'Operations');
  ok(true, 'dragging a row onto another moves it there: ' + await names());
  // sections follow the saved order
  await page.keyboard.press('Escape');
  const sh = (await heads(page)).map((x) => x.replace(/ \(\d+\)$/, '').toLowerCase());
  const exp = (await names()).split(',').map((x) => x.toLowerCase()).filter((x) => sh.includes(x));
  ok(sh.join() === exp.join(), 'page sections follow the saved order: ' + sh.join(', '));
  await page.click('#cbtn');
  // A-Z button
  ok((await page.getAttribute('#cmsort', 'aria-label')) === 'Sort categories A to Z', 'A-Z button has its label');
  await page.click('#cmsort');
  await page.waitForFunction(() => window.__db.settings.categories.names[0] === 'Development');
  const az = (await names()).split(',');
  ok(az.slice(0, -1).every((x, i, a) => i === 0 || a[i - 1].toLowerCase() <= x.toLowerCase()) && az[az.length - 1] === 'Uncategorized', 'A-Z button sorts once, Uncategorized last: ' + az.join(', '));
  await page.fill('#cmnew', 'Aardvark'); await page.click('#cmaddbtn');
  await page.waitForFunction(() => window.__db.settings.categories.names.includes('Aardvark'));
  const az2 = (await names()).split(',');
  ok(az2[az2.length - 2] === 'Aardvark' && az2[az2.length - 1] === 'Uncategorized', 'after A-Z, a new category still goes at the end: ' + az2.join(', '));
  await page.keyboard.press('Escape');
  ok(await page.$eval('#cmodal', (e) => e.hidden), 'Escape closes the modal');
  await page.click('#cbtn'); await page.click('#cmclose');
  ok(await page.$eval('#cmodal', (e) => e.hidden), 'Close button closes the modal');

  ok(errors.length === 0, 'no page errors after all actions' + (errors.length ? ': ' + errors.join('; ') : ''));

  // rename failure: row update refused, list unchanged
  {
    const t = await openPage(browser, 'light');
    await t.page.click('#cbtn');
    await t.page.evaluate(() => { window.__failUpdate = 'a1'; });
    const before2 = await t.page.evaluate(() => window.__db.settings.categories.names.join());
    const oi = (await t.page.$$eval('#cmlist input', (a) => a.map((x) => x.value))).indexOf('Operations');
    await t.page.fill('#cmname' + oi, 'Ops');
    await t.page.click('#cmlist li:nth-child(' + (oi + 1) + ') .cmb:has-text("Save")');
    await t.page.waitForFunction(() => document.getElementById('cmnote').textContent.includes('refused'));
    ok(await t.page.evaluate((b) => window.__db.settings.categories.names.join() === b, before2), 'failed row update leaves the category list unchanged');
    ok((await t.page.textContent('#cmnote')).includes('Nothing was changed'), 'failed row update shows a message');
    await t.ctx.close();
  }

  // 0 rows
  {
    const t = await openPage(browser, 'light', { empty: true, noRows: true });
    ok(t.errors.length === 0, 'empty database: no page errors');
    ok((await t.page.textContent('#state')).includes('No items yet') && (await t.page.$eval('#state', (e) => !e.hidden)), 'empty database shows the empty state');
    await t.ctx.close();
  }
  // cached empty snapshot first, then real data
  {
    const t = await openPage(browser, 'light', { cacheFirst: true, noRows: true });
    ok(!(await t.page.textContent('#state')).includes('No items yet'), 'cached empty snapshot does not show No items yet');
    await t.page.waitForSelector('section h2', { timeout: 3000 });
    ok(true, 'definitive snapshot after a cached one renders rows');
    await t.ctx.close();
  }
  // db unavailable
  {
    const t = await openPage(browser, 'light', { noDb: true, noRows: true });
    ok((await t.page.textContent('#state')).includes('not available'), 'db unavailable shows a message');
    ok(t.errors.length === 0, 'db unavailable: no page errors');
    await t.ctx.close();
  }
  // unavailable error then one resubscribe
  {
    const t = await openPage(browser, 'light', { itemsError: 'unavailable', errorTimes: 1, noRows: true });
    await t.page.waitForSelector('section h2', { timeout: 5000 }).then(() => ok(true, 'unavailable error: resubscribed once and rows loaded'), () => ok(false, 'unavailable error: resubscribed once and rows loaded'));
    await t.ctx.close();
  }
  // terminal error is visible
  {
    const t = await openPage(browser, 'light', { itemsError: 'revoked', errorTimes: 5, noRows: true });
    ok((await t.page.textContent('#state')).includes('could not be loaded') && (await t.page.$eval('#state', (e) => !e.hidden)), 'terminal error shows a visible message');
    await t.ctx.close();
  }
  // XSS title
  {
    const t = await openPage(browser, 'light', { title: '<img src=x onerror=alert(1)>' });
    let dialog = false; t.page.on('dialog', (d) => { dialog = true; d.dismiss(); });
    await t.page.waitForTimeout(300);
    ok((await t.page.$$eval('.ttl', (a) => a.map((x) => x.textContent))).includes('<img src=x onerror=alert(1)>') && (await t.page.$$('.ttl img')).length === 0 && !dialog, 'XSS title is rendered as text');
    await t.ctx.close();
  }
  // 375px
  {
    const t = await openPage(browser, 'light', {}, 375);
    ok(await t.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), '375px: no sideways scroll');
    for (const [b, m] of [['#fbtn', '#fmenu'], ['#obtn', '#omenu'], ['#abtn', '#amenu']]) {
      await t.page.click(b);
      const r = await t.page.evaluate(([bb, mm]) => ({ tb: document.querySelector(bb).getBoundingClientRect().bottom, mt: document.querySelector(mm).getBoundingClientRect().top, ml: document.querySelector(mm).getBoundingClientRect().left, mr: document.querySelector(mm).getBoundingClientRect().right }), [b, m]);
      ok(r.mt >= r.tb && r.ml >= 0 && r.mr <= 375, '375px: ' + m + ' opens below its toolbar button (' + Math.round(r.mt) + ' >= ' + Math.round(r.tb) + ')');
      await t.page.keyboard.press('Escape');
    }
    ok(await t.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), '375px: no sideways scroll with menus used');
    await t.ctx.close();
  }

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
})().catch((e) => { console.log('FAIL test run crashed: ' + e.message); console.error(e); process.exit(1); });
