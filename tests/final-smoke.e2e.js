/* Smoke test final (Tahap 3): alur inti dari index.html via file://.
 * Jalankan: node tests/final-smoke.e2e.js
 * Untuk menguji hasil ekstrak ZIP: set APP_ROOT=<folder berisi index.html>. */
'use strict';
const fs = require('fs');
const path = require('path');
const { URL, OUT, launch, sleep, reporter, helpers, collectErrors } = require('./lib');

const R = reporter(process.env.APP_ROOT ? 'final-smoke-zip' : 'final-smoke');
const { check } = R;

(async () => {
  console.log('URL:', URL);
  const browser = await launch();
  const page = await browser.newPage();
  const errors = collectErrors(page);
  const H = helpers(page);
  const DL = path.join(OUT, 'final-dl');
  fs.mkdirSync(DL, { recursive: true });
  fs.readdirSync(DL).forEach((f) => fs.unlinkSync(path.join(DL, f)));
  const cdp = await page.createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL });

  await page.setViewport({ width: 1440, height: 900 });
  // Tanpa preferensi tersimpan, tema awal mengikuti OS; paksa 'light' agar uji toggle deterministik
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
  await page.goto(URL + '#/beranda', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle0' });

  // 1. index.html terbuka langsung
  check('index.html terbuka dari file:// dan Beranda tampil', await page.evaluate(() => location.protocol === 'file:' && !!window.FP && document.querySelector('main').innerText.length > 200));
  const txs = () => page.evaluate(() => JSON.parse(localStorage.getItem('fp_transactions') || '[]'));
  const paid = () => page.evaluate(() => JSON.parse(localStorage.getItem('fp_paid_status') || '{}'));
  const seedCount = (await txs()).length;

  // 2. Lima menu utama via navbar
  for (const [nav, hash, word] of [['tagihan', '#/tagihan', 'Tagihan'], ['kuliah', '#/kuliah', 'Kuliah'], ['pulsa', '#/pulsa', 'Pulsa'], ['riwayat', '#/riwayat', 'Riwayat'], ['beranda', '#/beranda', 'Saldo']]) {
    await page.click('.main-nav a[data-nav="' + nav + '"]'); await sleep(300);
    const r = await page.evaluate((n) => ({ hash: location.hash, active: document.querySelector('.main-nav a[data-nav="' + n + '"]').getAttribute('aria-current'), text: document.querySelector('main').innerText }), nav);
    check('Menu ' + nav + ' berfungsi', r.hash.startsWith(hash) && r.active === 'page' && r.text.includes(word), r.hash + ' aria-current=' + r.active);
  }

  const choose = async (method, bank) => {
    await page.click('input[name="method"][value="' + method + '"]');
    if (bank) await page.click('[data-bank="' + bank + '"]');
    await page.click('#agree');
    await page.click('#pay-now');
    return H.waitHash(/#\/pembayaran$/);
  };
  const payNow = async () => {
    await page.waitForSelector('#confirm-pay', { timeout: 4000 });
    await page.click('#confirm-pay');
    const ok = await H.waitHash(/#\/struk\//, 6000);
    await sleep(400);
    const modal = await page.evaluate(() => { const m = document.querySelector('.modal'); return m ? m.innerText : ''; });
    await page.keyboard.press('Escape'); await sleep(200);
    return { ok, modal, receipt: await page.evaluate(() => document.querySelector('main').innerText) };
  };

  // 3a. PLN via Virtual Account BCA
  await H.go('#/tagihan/pln'); await H.type('#bill-id', '123456789012'); await page.click('#check-btn'); await sleep(1700);
  await page.click('#to-checkout'); await sleep(300);
  check('PLN: lanjut ke VA', await choose('va', 'BCA'));
  await page.waitForSelector('#pay-code[data-raw]', { timeout: 4000 }).catch(() => null);
  const va = await page.$eval('#pay-code', (e) => e.dataset.raw).catch(() => '');
  check('PLN: nomor VA BCA 16 digit', /^39001\d{11}$/.test(va), va);
  let r = await payNow();
  check('PLN via VA berhasil (modal + struk Rp252.500)', r.ok && r.modal.includes('Pembayaran Berhasil') && r.receipt.includes('Rp252.500'));

  // 3b. SPP cicilan 4 & 5 via QRIS
  await H.go('#/kuliah'); await H.type('#tq', '231011401029'); await page.click('#tq-btn'); await sleep(1700);
  await page.click('#inst-4'); await page.click('#inst-5'); await page.click('#spp-go'); await sleep(300);
  check('SPP: lanjut ke QRIS', await choose('qris'));
  await page.waitForSelector('#qr-box[data-engine]', { timeout: 6000 }).catch(() => null);
  const qr = await page.evaluate(() => ({ engine: document.querySelector('#qr-box') && document.querySelector('#qr-box').dataset.engine, cd: (document.querySelector('#countdown') || {}).textContent }));
  check('SPP: QR tampil + countdown 5 menit', qr.engine === 'qrcodejs' && /^0[45]:\d\d$/.test((qr.cd || '').trim()), JSON.stringify(qr));
  r = await payNow();
  check('SPP via QRIS berhasil (struk Rp1.502.500)', r.ok && r.modal.includes('Pembayaran Berhasil') && r.receipt.includes('Rp1.502.500'));

  // 3c. Pulsa Telkomsel 50.000 via Teller
  await H.go('#/pulsa'); await H.type('#phone', '081234567890'); await page.click('[data-nominal="50000"]'); await page.click('#topup-go'); await sleep(300);
  check('Pulsa: lanjut ke Teller', await choose('teller'));
  await page.waitForSelector('#pay-code[data-raw]', { timeout: 4000 }).catch(() => null);
  const tc = await page.$eval('#pay-code', (e) => e.dataset.raw).catch(() => '');
  check('Pulsa: kode kasir unik FPK', /^FPK\d{4}[A-Z0-9]{5}$/.test(tc), tc);
  r = await payNow();
  check('Pulsa via Teller berhasil (struk Rp51.500)', r.ok && r.modal.includes('Pembayaran Berhasil') && r.receipt.includes('Rp51.500'));

  // 4. Status lunas & riwayat tersimpan (setelah reload)
  await page.reload({ waitUntil: 'networkidle0' });
  const list = await txs(); const p = await paid();
  check('Riwayat tersimpan: +3 transaksi setelah reload', list.length === seedCount + 3, seedCount + ' → ' + list.length);
  check('Status lunas tersimpan (PLN, SPP 4 & 5)', !!p['bill:pln:123456789012'] && !!p['spp:231011401029:4'] && !!p['spp:231011401029:5'], Object.keys(p).join(','));
  await H.go('#/tagihan/pln'); await H.type('#bill-id', '123456789012'); await page.click('#check-btn'); await sleep(1700);
  check('PLN 123456789012 tampil Lunas & tidak bisa dibayar lagi', !(await H.exists('#to-checkout')) && (await page.evaluate(() => document.querySelector('main').innerText)).includes('Lunas'));
  await H.go('#/kuliah'); await H.type('#tq', '231011401029'); await page.click('#tq-btn'); await sleep(1700);
  check('Progres SPP 5 dari 8 (62,5%)', /5 dari 8/.test(await page.evaluate(() => document.querySelector('#spp-progress').innerText)) && (await page.evaluate(() => document.querySelector('#spp-progress').innerText)).includes('62,5%'));
  await H.go('#/riwayat'); await sleep(300);
  check('Riwayat menampilkan transaksi baru', (await page.evaluate(() => document.querySelector('main').innerText)).includes('Pulsa Telkomsel'));

  // 5. Cetak & unduh PDF
  await page.click('.table tbody a.link-btn'); await sleep(300);
  await page.evaluate(() => { window.__prints = 0; window.print = () => { window.__prints++; }; });
  await page.click('#print-btn');
  check('Cetak Struk memanggil dialog cetak', (await page.evaluate(() => window.__prints)) === 1);
  await page.emulateMediaType('print');
  const vis = await page.evaluate(() => ({ header: getComputedStyle(document.querySelector('.site-header')).display, footer: getComputedStyle(document.querySelector('.site-footer')).display, area: getComputedStyle(document.querySelector('.print-area')).visibility }));
  check('Mode cetak: hanya area struk', vis.header === 'none' && vis.footer === 'none' && vis.area === 'visible', JSON.stringify(vis));
  await page.emulateMediaType(null);
  await page.click('#pdf-btn');
  let f = null;
  for (let i = 0; i < 40 && !f; i++) { await sleep(150); f = fs.readdirSync(DL).find((x) => x.endsWith('.pdf')); }
  const buf = f ? fs.readFileSync(path.join(DL, f)) : Buffer.alloc(0);
  check('Unduh PDF menghasilkan file PDF valid', !!f && buf.slice(0, 4).toString() === '%PDF' && buf.length > 2000, f + ' ' + buf.length + 'B');

  // 6. Dark mode + mobile
  await H.go('#/beranda');
  const th0 = await page.$eval('html', (e) => e.getAttribute('data-theme'));
  check('Tema awal terang (prefers-color-scheme: light)', th0 === 'light', th0);
  await page.click('#theme-toggle'); await sleep(150);
  await page.reload({ waitUntil: 'networkidle0' });
  check('Dark mode aktif & tersimpan setelah reload', (await page.$eval('html', (e) => e.getAttribute('data-theme'))) === 'dark');
  await page.setViewport({ width: 390, height: 844 });
  const bad = [];
  for (const h of ['#/beranda', '#/tagihan/pln', '#/kuliah', '#/pulsa', '#/riwayat', '#/bantuan', '#/struk/' + list[0].id]) {
    await page.goto(URL + h, { waitUntil: 'networkidle0' }); await page.reload({ waitUntil: 'networkidle0' }); await sleep(150);
    const m = await page.evaluate(() => ({ ov: document.documentElement.scrollWidth - window.innerWidth, theme: document.documentElement.getAttribute('data-theme') }));
    if (m.ov > 0 || m.theme !== 'dark') bad.push(h + ' ov=' + m.ov + ' ' + m.theme);
  }
  check('Mobile 390px + dark: tanpa overflow horizontal di 7 halaman', bad.length === 0, bad.join('; '));
  await page.click('#menu-toggle'); await sleep(100);
  const mn = await page.evaluate(() => !document.querySelector('#mobile-nav').hidden);
  await page.click('#mobile-nav a[data-nav="riwayat"]'); await sleep(250);
  check('Menu mobile terbuka & navigasi berfungsi', mn && (await page.evaluate(() => location.hash)) === '#/riwayat');

  // 7. Error JavaScript
  check('Tidak ada error JavaScript / resource gagal', errors.length === 0, errors.join(' | '));

  await page.evaluate(() => localStorage.clear());
  await browser.close();
  R.finish();
})().catch((e) => { console.error('CRASH', e); process.exit(1); });
