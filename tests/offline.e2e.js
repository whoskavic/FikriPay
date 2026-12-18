/* Pengujian mode offline: SEMUA request http(s) (Google Fonts, Material Symbols,
 * cdnjs QRCode.js & jsPDF) diblokir. Memastikan fallback berfungsi:
 * font sistem, glyph ikon pengganti (termasuk ikon layanan beranda),
 * QR & PDF dari salinan lokal assets/vendor.
 * Jalankan: node tests/offline.e2e.js */
'use strict';
const fs = require('fs');
const path = require('path');
const { URL, OUT, launch, sleep, reporter, helpers } = require('./lib');

const R = reporter('offline');
const check = R.check;
const DL = path.join(OUT, 'downloads-offline');
fs.mkdirSync(DL, { recursive: true });

(async () => {
  const browser = await launch();
  const page = await browser.newPage();
  const H = helpers(page);
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', (r) => (r.url().startsWith('http') ? r.abort() : r.continue()));
  await page.setViewport({ width: 1440, height: 900 });
  const cdp = await page.createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL });

  await page.goto(URL + '#/beranda', { waitUntil: 'load' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load' });
  await sleep(4500);   // batas waktu deteksi font ikon (4 detik)

  check('Offline: aplikasi tetap tampil (saldo)', (await H.text('#balance')) === 'Rp5.250.000');
  check('Offline: kelas .icons-fallback aktif', await page.$eval('html', (e) => e.classList.contains('icons-fallback')));
  const svc = await page.$$eval('.service .cat-icon .ms', (els) => els.map((e) => getComputedStyle(e, '::before').content));
  check('Offline: 8 ikon layanan beranda memakai glyph pengganti', svc.length === 8 && svc.every((c) => c && c !== 'none' && c !== '""'), svc.join(' '));
  check('Offline: font sistem dipakai (Plus Jakarta Sans tidak tersedia)', await page.evaluate(() => !Array.from(document.fonts).some((f) => /Plus Jakarta/.test(f.family) && f.status === 'loaded')));
  await page.screenshot({ path: path.join(OUT, 'offline-beranda.png') });

  // QR dari salinan lokal
  await page.evaluate(() => FP.checkout.create({ type: 'bill', category: 'pln', id: '123456789012' }));
  await page.evaluate(() => FP.checkout.setMethod('qris', null));
  await H.go('#/pembayaran');
  await page.waitForSelector('#qr-box[data-engine]', { timeout: 6000 }).catch(() => null);
  check('Offline: QR dirender QRCode.js dari assets/vendor', (await page.$eval('#qr-box', (e) => e.dataset.engine).catch(() => null)) === 'qrcodejs');
  await page.click('#confirm-pay');
  const ok = await H.waitHash(/#\/struk\//, 6000);
  await sleep(300);
  await page.keyboard.press('Escape');
  check('Offline: pembayaran QRIS berhasil', ok);
  // PDF dari salinan lokal
  await page.click('#pdf-btn');
  let f = null;
  for (let i = 0; i < 50 && !f; i++) { await sleep(150); f = fs.readdirSync(DL).find((x) => x.endsWith('.pdf')); }
  check('Offline: Unduh PDF memakai jsPDF lokal', !!f && fs.readFileSync(path.join(DL, f)).slice(0, 4).toString() === '%PDF', f);
  check('Offline: tidak ada error JavaScript', pageErrors.length === 0, pageErrors.join(' | '));

  await page.evaluate(() => localStorage.clear());
  await browser.close();
  R.finish();
})().catch((e) => { console.error('CRASH', e); process.exit(1); });
