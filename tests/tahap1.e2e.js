/* Pengujian regresi Tahap 1 FikriPay — 117 pemeriksaan (navigasi, validasi, kalkulasi,
 * riwayat, tema, responsif 1440/768/390 x terang/gelap, mobile, keyboard).
 * Jalankan: node tests/tahap1.e2e.js   (lihat tests/README.md) */
'use strict';
const path = require('path');
const fs = require('fs');
const { URL, OUT, launch, sleep, reporter } = require('./lib');
const SHOTS = path.join(OUT, 'tahap1');
fs.mkdirSync(SHOTS, { recursive: true });
const R = reporter('tahap1');
const check = R.check;

(async () => {
  const browser = await launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  page.on('requestfailed', (r) => errors.push('REQFAIL ' + r.url() + ' ' + (r.failure() && r.failure().errorText)));
  await page.setViewport({ width: 1440, height: 900 });

  const go = async (hash) => { await page.evaluate((h) => { location.hash = h; }, hash); await sleep(150); };
  const text = (sel) => page.$eval(sel, (e) => e.textContent.trim()).catch(() => null);
  const type = async (sel, val) => { await page.$eval(sel, (e) => { e.value = ''; }); await page.type(sel, val); };

  await page.goto(URL, { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle0' });

  // ---------- Beranda ----------
  check('Beranda: nav aktif', (await text('.main-nav a.active')) === 'Beranda');
  check('Beranda: saldo Rp5.250.000', (await text('#balance')) === 'Rp5.250.000');
  await page.click('#toggle-balance');
  check('Beranda: toggle saldo sembunyi', (await text('#balance')).includes('•'));
  await page.click('#toggle-balance');
  const t1 = await text('.promo-title');
  await page.click('#promo-next'); await sleep(100);
  check('Beranda: carousel next', (await text('.promo-title')) !== t1, await text('.promo-title'));
  const arrowsOverlap = await page.evaluate(() => {
    const a = document.querySelector('#promo-next').getBoundingClientRect();
    const t = document.querySelector('.promo-text').getBoundingClientRect();
    const img = document.querySelector('.promo-art img').getBoundingClientRect();
    const ov = (r1, r2) => !(r1.right <= r2.left || r1.left >= r2.right || r1.bottom <= r2.top || r1.top >= r2.bottom);
    return ov(a, t) || ov(a, img);
  });
  check('Beranda: panah carousel tidak menutupi konten', !arrowsOverlap);
  check('Beranda: 8 layanan', (await page.$$('.service')).length === 8);
  await page.click('#qt-pln');
  check('Beranda: tab PLN mengubah label', (await text('label[for="q1"]')) === 'ID Pelanggan PLN');
  await page.click('#qt-pulsa');
  await type('#q1', '0812');
  await page.click('#quick-panel button[type="submit"]');
  check('Beranda: pulsa invalid -> error', (await text('#q1-msg')).length > 0 && (await page.$eval('#q1', (e) => e.getAttribute('aria-invalid'))) === 'true', await text('#q1-msg'));
  await type('#q1', '081234567890');
  await page.select('#q2', '50000');
  await page.click('#quick-panel button[type="submit"]'); await sleep(200);
  check('Pembayaran Cepat pulsa -> #/pulsa', page.url().endsWith('#/pulsa'));
  check('Pulsa: diteruskan nomor & total Rp51.500', (await page.$eval('#phone', (e) => e.value)) === '081234567890' && (await text('#preview .total-row .v')) === 'Rp51.500');
  check('Pulsa: Telkomsel terpilih otomatis', (await page.$eval('[data-prov="telkomsel"]', (e) => e.getAttribute('aria-checked'))) === 'true');
  check('Nav aktif Pulsa', (await text('.main-nav a.active')) === 'Pulsa & Paket Data');
  await page.screenshot({ path: SHOTS + '/pulsa-1440.png', fullPage: true });

  // Pembayaran cepat PLN -> auto cek
  await go('#/beranda');
  await page.click('#qt-pln');
  await type('#q1', '123456789012');
  await page.click('#quick-panel button[type="submit"]'); await sleep(1800);
  check('Pembayaran Cepat PLN -> auto cek total Rp252.500', (await text('#bill-summary .total-row .v')) === 'Rp252.500');
  await go('#/beranda');
  await page.click('#qt-kuliah');
  await type('#q1', '986248962486438');
  await page.click('#quick-panel button[type="submit"]'); await sleep(1800);
  check('Pembayaran Cepat kode UTS -> detail', ((await text('#tuition-result')) || '').includes('Tagihan UTS'));

  // ---------- Tagihan ----------
  await go('#/tagihan/pln');
  await type('#bill-id', '12ab');
  check('Tagihan: huruf ditolak real-time', (await page.$eval('#bill-id', (e) => e.getAttribute('aria-invalid'))) === 'true', await text('#bill-msg'));
  await type('#bill-id', '1234567');
  await page.click('#check-btn'); await sleep(100);
  check('Tagihan: <8 digit submit error', (await text('#bill-msg')).includes('Minimal 8'), await text('#bill-msg'));
  await type('#bill-id', '123456789012');
  await page.click('#check-btn'); await sleep(200);
  check('Tagihan: loading tampil', !!(await page.$('#bill-result .result-loading')));
  await sleep(1600);
  check('Tagihan: PLN total Rp252.500', (await text('#bill-summary .total-row .v')) === 'Rp252.500');
  check('Tagihan: nama tampil', ((await text('#bill-result')) || '').includes('M. Fikri Avishena Parinduri'));
  await page.screenshot({ path: SHOTS + '/tagihan-1440.png', fullPage: true });
  await page.type('#bill-id', '3');
  check('Tagihan: ubah input menghapus hasil', !(await page.$('#to-checkout')));
  await type('#bill-id', '456789012345'); await page.click('#check-btn'); await sleep(1700);
  check('Tagihan: lunas tidak bisa dibayar', !(await page.$('#to-checkout')) && ((await text('#bill-summary')) || '').includes('sudah lunas'));
  await type('#bill-id', '111111111111'); await page.click('#check-btn'); await sleep(1700);
  check('Tagihan: tidak terdaftar', ((await text('#bill-result')) || '').includes('tidak terdaftar'));
  await page.click('[data-cat="seminar"]');
  check('Tagihan: ganti kategori reset input', (await page.$eval('#bill-id', (e) => e.value)) === '');
  await type('#bill-id', 'sem2026web01');
  check('Tagihan: seminar uppercase', (await page.$eval('#bill-id', (e) => e.value)) === 'SEM2026WEB01');
  await page.click('#check-btn'); await sleep(1700);
  check('Tagihan: seminar ditemukan', (await text('#bill-summary .total-row .v')) === 'Rp152.500');
  for (const [cat, id, total] of [['pdam', '11223344', 'Rp127.500'], ['internet', '556677889900', 'Rp287.500']]) {
    await page.click('[data-cat="' + cat + '"]'); await type('#bill-id', id); await page.click('#check-btn'); await sleep(1700);
    check('Tagihan: ' + cat + ' ' + id + ' total ' + total, (await text('#bill-summary .total-row .v')) === total, await text('#bill-summary .total-row .v'));
  }

  // ---------- Checkout ----------
  await page.click('[data-cat="pln"]'); await type('#bill-id', '123456789012'); await page.click('#check-btn'); await sleep(1700);
  await page.click('#to-checkout'); await sleep(200);
  check('Checkout: route', page.url().endsWith('#/checkout'));
  check('Checkout: total Rp252.500', (await text('.sticky-aside .total-row .v')) === 'Rp252.500');
  check('Checkout: nav aktif Bayar Tagihan', (await text('.main-nav a.active')) === 'Bayar Tagihan');
  await page.click('#pay-now'); await sleep(100);
  check('Checkout: tanpa metode ditolak', (await text('#pm-msg')).includes('Pilih salah satu metode') && page.url().endsWith('#/checkout'));
  await page.click('input[name="method"][value="va"]');
  await page.click('#agree');
  await page.click('#pay-now'); await sleep(100);
  check('Checkout: VA tanpa bank ditolak', (await text('#bank-msg')).includes('Pilih bank'));
  await page.click('[data-bank="BCA"]');
  await page.screenshot({ path: SHOTS + '/checkout-1440.png', fullPage: true });
  await page.click('#pay-now'); await sleep(200);
  check('Checkout -> Instruksi', page.url().endsWith('#/pembayaran') && ((await text('.pay-tab.active')) === 'Virtual Account'));
  await page.screenshot({ path: SHOTS + '/payment-1440.png', fullPage: true });
  await page.reload({ waitUntil: 'networkidle0' });
  check('Instruksi: bertahan setelah refresh', ((await text('.big-total')) || '') === 'Rp252.500');
  await page.click('#change-method'); await sleep(200);
  check('Instruksi: ganti metode kembali ke checkout', page.url().endsWith('#/checkout'));
  await page.click('#co-back'); await sleep(200);
  check('Checkout: tombol Kembali', page.url().endsWith('#/tagihan/pln'));

  // ---------- SPP ----------
  await go('#/kuliah');
  await type('#tq', '23101140102'); await page.click('#tq-btn'); await sleep(100);
  check('SPP: NIM 11 digit ditolak', (await text('#tq-msg')).includes('tepat 12'));
  await type('#tq', '999999999999'); await page.click('#tq-btn'); await sleep(1700);
  check('SPP: NIM tidak terdaftar', ((await text('#tuition-result')) || '').includes('tidak terdaftar'));
  await type('#tq', '231011401029'); await page.click('#tq-btn'); await sleep(1700);
  check('SPP: tidak ada pilihan otomatis', (await page.$$eval('#spp-rows input:checked', (a) => a.length)) === 0);
  check('SPP: tombol lanjut nonaktif', await page.$eval('#spp-go', (e) => e.disabled));
  check('SPP: progress 3 dari 8 / 37,5%', ((await text('#spp-progress')) || '').includes('3 dari 8') && ((await text('#spp-progress')) || '').includes('37,5%'));
  check('SPP: sisa Rp3.750.000', ((await text('#spp-stats')) || '').includes('Rp3.750.000'));
  check('SPP: cicilan lunas disabled', await page.$eval('#inst-1', (e) => e.disabled));
  await page.click('#inst-4'); await page.click('#inst-5'); await sleep(50);
  check('SPP: pilih 4&5 subtotal Rp1.500.000 total Rp1.502.500', ((await text('#spp-summary')) || '').includes('Rp1.500.000') && (await text('#spp-summary .total-row .v')) === 'Rp1.502.500');
  await page.screenshot({ path: SHOTS + '/kuliah-1440.png', fullPage: true });
  await page.click('#sel-all');
  check('SPP: pilih semua = 5 belum lunas', (await page.$$eval('#spp-rows input:checked', (a) => a.length)) === 5 && (await text('#spp-summary .total-row .v')) === 'Rp3.752.500');
  await page.click('#spp-clear');
  check('SPP: batalkan pilihan', (await page.$$eval('#spp-rows input:checked', (a) => a.length)) === 0 && await page.$eval('#spp-go', (e) => e.disabled));
  await page.click('#inst-4'); await page.click('#inst-5');
  await page.click('#spp-go'); await sleep(200);
  check('SPP -> checkout Rp1.502.500', page.url().endsWith('#/checkout') && (await text('.sticky-aside .total-row .v')) === 'Rp1.502.500');
  await go('#/kuliah');
  await page.click('#tab-kode');
  await type('#tq', '986248962486438'); await page.click('#tq-btn'); await sleep(1700);
  const kt = (await text('#tuition-result')) || '';
  check('Kode: UTS 20252 Belum Lunas', kt.includes('Tagihan UTS') && kt.includes('20252') && kt.includes('Belum Lunas'));
  await type('#tq', '986248962486439'); await page.click('#tq-btn'); await sleep(1700);
  check('Kode: UAS lunas tak bisa dibayar', !(await page.$('#code-go')));
  await page.click('#tab-nim');
  check('Kode: ganti mode reset hasil', ((await text('#tuition-result')) || '') === '');

  // ---------- Pulsa ----------
  await go('#/pulsa');
  await type('#phone', '0712345678');
  check('Pulsa: tidak diawali 08', (await text('#phone-msg')).includes('08'));
  await page.click('[data-prov="xl"]');
  await type('#phone', '081234567890');
  check('Pulsa: mismatch operator', ((await text('#mismatch')) || '').includes('Telkomsel'));
  await page.click('#use-detected');
  check('Pulsa: gunakan operator terdeteksi', (await page.$eval('[data-prov="telkomsel"]', (e) => e.getAttribute('aria-checked'))) === 'true');
  await page.click('[data-nominal="50000"]');
  check('Pulsa: preview Rp51.500', (await text('#preview .total-row .v')) === 'Rp51.500');
  await type('#custom', '15500');
  check('Pulsa: custom bukan kelipatan ditolak', (await text('#custom-msg')).includes('kelipatan'));
  await type('#custom', '15000');
  check('Pulsa: custom 15000 -> Rp16.500', (await text('#preview .total-row .v')) === 'Rp16.500');
  await page.click('#tab-data');
  await page.click('[data-pkg="tsel-2"]');
  check('Data: paket Telkomsel Rp86.500', (await text('#preview .total-row .v')) === 'Rp86.500');
  await type('#phone', '087812345678');
  check('Data: ganti ke XL reset paket', ((await text('#product-panel')) || '').includes('XL') && (await text('#preview .total-row .v')) === 'Rp0');
  await page.click('[data-pkg="xl-1"]');
  await page.click('#topup-go'); await sleep(200);
  check('Data -> checkout', page.url().endsWith('#/checkout') && (await text('.sticky-aside .total-row .v')) === 'Rp40.500');
  for (const p of ['0895', '0881', '0831', '0857']) {
    await go('#/pulsa'); await type('#phone', p + '12345678');
    check('Prefix ' + p + ' terdeteksi', ((await text('#phone-msg')) || '').includes('terdeteksi'), await text('#phone-msg'));
  }

  // ---------- Riwayat ----------
  await go('#/riwayat');
  check('Riwayat: 10 seed (8 per halaman)', ((await text('.table-foot-left')) || '').includes('dari 10'));
  await page.screenshot({ path: SHOTS + '/riwayat-1440.png', fullPage: true });
  await page.select('#f-service', 'kuliah'); await sleep(50);
  check('Riwayat: filter kuliah = 4', ((await text('.table-foot-left')) || '').includes('dari 4'));
  await page.click('#f-reset'); await sleep(50);
  await page.type('#f-q', 'Rina'); await sleep(400);
  check('Riwayat: cari "Rina" = 1', ((await text('.table-foot-left')) || '').includes('dari 1'));
  await page.click('#f-reset'); await sleep(50);
  await page.click('.pager button[aria-label="Halaman 2"]'); await sleep(50);
  check('Riwayat: halaman 2', ((await text('.table-foot-left')) || '').includes('9–10'));
  await page.click('.table tbody a.link-btn'); await sleep(200);
  check('Riwayat -> struk', page.url().includes('#/struk/FKP-') && ((await text('.receipt')) || '').includes('Bukti Pembayaran'));
  await page.screenshot({ path: SHOTS + '/struk-1440.png', fullPage: true });
  await go('#/riwayat');
  await page.click('#clear-history'); await sleep(100);
  check('Riwayat: modal konfirmasi fokus', await page.evaluate(() => document.activeElement && document.activeElement.closest('.modal') !== null));
  await page.keyboard.press('Escape'); await sleep(50);
  check('Riwayat: Escape menutup modal', await page.$eval('#modal-root', (e) => e.hidden));
  await page.click('#clear-history'); await sleep(100);
  await page.click('.modal .btn-danger'); await sleep(100);
  check('Riwayat: dihapus -> empty state', ((await text('#list')) || '').includes('kosong'));
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(100);
  check('Riwayat: tidak di-seed ulang setelah refresh', ((await text('#list')) || '').includes('kosong'));
  await go('#/tagihan/pln'); await type('#bill-id', '456789012345'); await page.click('#check-btn'); await sleep(1700);
  check('Hapus riwayat tidak membuka tagihan lunas', !(await page.$('#to-checkout')));
  await go('#/beranda');
  check('Beranda: transaksi kosong', ((await text('.home-bottom')) || '').includes('Belum ada transaksi'));

  // ---------- Tema ----------
  const th0 = await page.$eval('html', (e) => e.getAttribute('data-theme'));
  await page.click('#theme-toggle');
  await page.reload({ waitUntil: 'networkidle0' });
  const th1 = await page.$eval('html', (e) => e.getAttribute('data-theme'));
  check('Tema tersimpan setelah refresh', th1 !== th0 && th1 === (await page.evaluate(() => localStorage.getItem('fp_theme'))), th0 + '->' + th1);
  // reset demo
  await page.click('#user-btn'); await page.click('#reset-demo'); await sleep(100); await page.click('.modal .btn-danger'); await sleep(200);
  check('Reset demo: seed kembali', (await page.evaluate(() => JSON.parse(localStorage.getItem('fp_transactions')).length)) === 10);

  // ---------- Screenshot responsif & tema ----------
  const views = ['beranda', 'tagihan/pln', 'kuliah', 'pulsa', 'riwayat', 'bantuan'];
  for (const theme of ['dark', 'light']) {
    await page.evaluate((t) => localStorage.setItem('fp_theme', t), theme);
    for (const [w, h] of [[1440, 900], [768, 1024], [390, 844]]) {
      await page.setViewport({ width: w, height: h });
      for (const v of views) {
        await page.goto(URL + '#/' + v, { waitUntil: 'networkidle0' }); await sleep(150);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        check('Tanpa overflow horizontal ' + v + ' @' + w + ' ' + theme, overflow <= 0, 'overflow=' + overflow);
        if ((theme === 'dark' && w === 1440) || (theme === 'light' && w !== 1440) || (theme === 'dark' && w === 390 && v === 'beranda'))
          await page.screenshot({ path: SHOTS + '/' + v.replace('/', '-') + '-' + w + '-' + theme + '.png', fullPage: true });
      }
    }
  }
  // Menu mobile
  await page.setViewport({ width: 390, height: 844 });
  await page.goto(URL + '#/beranda', { waitUntil: 'networkidle0' });
  check('Mobile: nav desktop tersembunyi', await page.$eval('.main-nav', (e) => getComputedStyle(e).display === 'none'));
  await page.click('#menu-toggle'); await sleep(50);
  check('Mobile: menu terbuka', await page.$eval('#mobile-nav', (e) => !e.hidden && getComputedStyle(e).display !== 'none'));
  await page.screenshot({ path: SHOTS + '/mobile-menu-390.png' });
  await page.click('#mobile-nav a[data-nav="riwayat"]'); await sleep(200);
  check('Mobile: navigasi via menu', page.url().endsWith('#/riwayat') && await page.$eval('#mobile-nav', (e) => e.hidden));

  // Keyboard: tab menuju nav
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(URL + '#/beranda', { waitUntil: 'networkidle0' });
  await page.reload({ waitUntil: 'networkidle0' });
  await page.keyboard.press('Tab');
  check('Keyboard: skip link fokus pertama', (await page.evaluate(() => document.activeElement.className)) === 'skip-link');

  check('Tidak ada error console / request gagal', errors.length === 0, errors.join(' | '));
  await browser.close();
  R.finish();
})().catch((e) => { console.error('CRASH', e); process.exit(1); });
