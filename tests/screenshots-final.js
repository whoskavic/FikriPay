/* Screenshot halaman utama aplikasi aktual untuk README (docs/screenshots/final/).
 * Desktop 1440 & mobile 390, tema terang + beberapa tema gelap. Data awal (seed) demo.
 * Jalankan: node tests/screenshots-final.js */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, URL, launch, sleep, helpers, collectErrors } = require('./lib');

const DIR = path.join(ROOT, 'docs', 'screenshots', 'final');
fs.mkdirSync(DIR, { recursive: true });

(async () => {
  const browser = await launch();
  const page = await browser.newPage();
  const errors = collectErrors(page);
  const H = helpers(page);
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);

  const shot = async (name) => {
    await page.evaluate(() => { document.querySelectorAll('#toast-region > *').forEach((t) => t.remove()); window.scrollTo(0, 0); });
    await sleep(350);
    await page.screenshot({ path: path.join(DIR, name + '.png'), fullPage: true });
    console.log('ok', name);
  };
  const fresh = async (theme, w, h) => {
    await page.setViewport({ width: w, height: h });
    await page.goto(URL + '#/beranda', { waitUntil: 'networkidle0' });
    await page.evaluate((t) => { localStorage.clear(); localStorage.setItem('fp_theme', t); localStorage.setItem('fp_balance_hidden', '0'); }, theme);
    await page.reload({ waitUntil: 'networkidle0' });
    await page.evaluate(() => document.fonts.ready);
  };

  for (const [tag, w, h] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    await fresh('light', w, h);
    await shot(tag + '-01-beranda');
    await H.go('#/tagihan/pln'); await H.type('#bill-id', '123456789012'); await page.click('#check-btn'); await sleep(1700);
    await shot(tag + '-02-tagihan-pln');
    await H.go('#/kuliah'); await H.type('#tq', '231011401029'); await page.click('#tq-btn'); await sleep(1700);
    await page.click('#inst-4'); await page.click('#inst-5'); await sleep(200);
    await shot(tag + '-03-biaya-kuliah-nim');
    await H.go('#/kuliah'); await page.click('#tab-kode'); await sleep(150);
    await H.type('#tq', '986248962486438'); await page.click('#tq-btn'); await sleep(1700);
    await shot(tag + '-04-biaya-kuliah-kode-uts');
    await H.go('#/pulsa'); await H.type('#phone', '081234567890'); await page.click('[data-nominal="50000"]'); await sleep(200);
    await shot(tag + '-05-pulsa-paket-data');
    await H.go('#/riwayat'); await sleep(300);
    await shot(tag + '-06-riwayat');
    await H.go('#/bantuan'); await sleep(200);
    await shot(tag + '-07-bantuan');
    await fresh('dark', w, h);
    await shot(tag + '-dark-01-beranda');
    await H.go('#/pulsa'); await H.type('#phone', '081234567890'); await page.click('[data-nominal="50000"]'); await sleep(200);
    await shot(tag + '-dark-05-pulsa-paket-data');
  }
  await page.evaluate(() => localStorage.clear());
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})().catch((e) => { console.error('CRASH', e); process.exit(1); });
