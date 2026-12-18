/* Ambil screenshot aplikasi aktual untuk dokumentasi (docs/screenshots/<folder>/).
 * Alur nyata: PLN via VA BCA, SPP 4&5 via QRIS, pulsa via Teller, QRIS kedaluwarsa,
 * modal sukses, struk, print preview, PDF jsPDF, progres SPP, riwayat — desktop 1440 & mobile 390.
 * Jalankan: node tests/screenshots.js [folder]   (default: tahap-2) */
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, URL, launch, sleep, helpers, collectErrors } = require('./lib');

const DIR = path.join(ROOT, 'docs', 'screenshots', process.argv[2] || 'tahap-2');
fs.mkdirSync(DIR, { recursive: true });

(async () => {
  const browser = await launch();
  const page = await browser.newPage();
  const errors = collectErrors(page);
  const H = helpers(page);
  const cdp = await page.createCDPSession();
  const DL = path.join(DIR, '.tmp-download');
  fs.mkdirSync(DL, { recursive: true });
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL });

  const shot = async (name, full = true) => {
    await page.evaluate(() => document.querySelectorAll('#toast-region > *').forEach((t) => t.remove()));
    if (full) await page.evaluate(() => window.scrollTo(0, 0));
    await sleep(350);
    await page.screenshot({ path: path.join(DIR, name + '.png'), fullPage: full });
    console.log('ok', name);
  };
  const fresh = async (theme, w, h) => {
    await page.setViewport({ width: w, height: h });
    await page.goto(URL + '#/beranda', { waitUntil: 'networkidle0' });
    await page.evaluate((t) => { localStorage.clear(); localStorage.setItem('fp_theme', t); localStorage.setItem('fp_balance_hidden', '0'); }, theme);
    await page.reload({ waitUntil: 'networkidle0' });
    await page.evaluate(() => document.fonts.ready);
  };
  const choose = async (method, bank) => {
    await page.click('input[name="method"][value="' + method + '"]');
    if (bank) await page.click('[data-bank="' + bank + '"]');
    await page.click('#agree');
    await page.click('#pay-now');
    await H.waitHash(/#\/pembayaran$/); await sleep(500);
  };
  const pay = async () => { await page.click('#confirm-pay'); await H.waitHash(/#\/struk\//, 6000); await sleep(500); };

  for (const [tag, w, h] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    await fresh('light', w, h);
    // 1. PLN via VA BCA
    await H.go('#/tagihan/pln'); await H.type('#bill-id', '123456789012'); await page.click('#check-btn'); await sleep(1700);
    await page.click('#to-checkout'); await sleep(300);
    await page.click('input[name="method"][value="va"]'); await page.click('[data-bank="BCA"]'); await page.click('#agree');
    await shot(tag + '-01-checkout-va-bca');
    await page.click('#pay-now'); await H.waitHash(/#\/pembayaran$/); await sleep(500);
    await shot(tag + '-02-instruksi-virtual-account');
    await page.click('#confirm-pay'); await sleep(150);
    if (tag === 'desktop') { await page.evaluate(() => document.querySelector('#confirm-pay').scrollIntoView({ block: 'center' })); await page.screenshot({ path: path.join(DIR, tag + '-03-memproses-pembayaran.png') }); console.log('ok processing'); }
    await H.waitHash(/#\/struk\//, 6000); await sleep(600);
    await shot(tag + '-04-modal-pembayaran-berhasil', false);
    await page.keyboard.press('Escape'); await sleep(150);
    await shot(tag + '-05-struk-pln');
    // 2. SPP 4 & 5 via QRIS
    await H.go('#/kuliah'); await H.type('#tq', '231011401029'); await page.click('#tq-btn'); await sleep(1700);
    await page.click('#inst-4'); await page.click('#inst-5'); await page.click('#spp-go'); await sleep(300);
    await choose('qris');
    await page.waitForSelector('#qr-box[data-engine]'); await sleep(400);
    await shot(tag + '-06-instruksi-qris');
    await pay(); await page.keyboard.press('Escape');
    await H.go('#/kuliah'); await H.type('#tq', '231011401029'); await page.click('#tq-btn'); await sleep(1700);
    await shot(tag + '-07-progres-spp-setelah-bayar');
    // 3. Pulsa via Teller
    await H.go('#/pulsa'); await H.type('#phone', '081234567890'); await page.click('[data-nominal="50000"]'); await page.click('#topup-go'); await sleep(300);
    await choose('teller');
    await shot(tag + '-08-instruksi-teller-kasir');
    await pay(); await page.keyboard.press('Escape'); await sleep(150);
    // 4. QRIS kedaluwarsa
    await page.evaluate(() => { FP.checkout.create({ type: 'bill', category: 'pdam', id: '5566778899' }); FP.checkout.setMethod('qris', null); });
    await H.go('#/pembayaran'); await page.waitForSelector('#qr-box[data-engine]');
    await page.evaluate(() => { const c = JSON.parse(localStorage.getItem('fp_checkout')); c.payment.expiresAt = Date.now() - 1000; localStorage.setItem('fp_checkout', JSON.stringify(c)); });
    await page.reload({ waitUntil: 'networkidle0' }); await page.waitForSelector('#qr-box[data-engine]'); await sleep(400);
    await shot(tag + '-09-qris-kedaluwarsa');
    await page.evaluate(() => FP.checkout.clear());
    // 5. Riwayat & beranda setelah transaksi
    await H.go('#/riwayat'); await sleep(300);
    await shot(tag + '-10-riwayat-setelah-transaksi');
    await H.go('#/beranda'); await sleep(300);
    await shot(tag + '-11-beranda-setelah-transaksi');
    // 6. Tema gelap
    await page.evaluate(() => localStorage.setItem('fp_theme', 'dark'));
    await page.evaluate(() => { FP.checkout.create({ type: 'bill', category: 'internet', id: '556677889900' }); FP.checkout.setMethod('qris', null); });
    await page.goto(URL + '#/pembayaran', { waitUntil: 'networkidle0' }); await page.reload({ waitUntil: 'networkidle0' }); await page.waitForSelector('#qr-box[data-engine]');
    await shot(tag + '-dark-12-instruksi-qris');
    await page.evaluate(() => FP.checkout.clear());
    const firstId = await page.evaluate(() => FP.storage.getTransactions()[0].id);
    await H.go('#/struk/' + firstId); await shot(tag + '-dark-13-struk');
    await H.go('#/riwayat'); await shot(tag + '-dark-14-riwayat');
    await H.go('#/kuliah'); await H.type('#tq', '231011401029'); await page.click('#tq-btn'); await sleep(1700);
    await shot(tag + '-dark-15-progres-spp');
    await H.go('#/beranda'); await shot(tag + '-dark-16-beranda');

    if (tag === 'desktop') {
      // Print preview struk (media print) + PDF hasil "Simpan sebagai PDF" Chrome
      await page.evaluate(() => localStorage.setItem('fp_theme', 'light'));
      await page.goto(URL + '#/struk/' + firstId, { waitUntil: 'networkidle0' }); await page.reload({ waitUntil: 'networkidle0' });
      await page.emulateMediaType('print'); await sleep(300);
      await page.screenshot({ path: path.join(DIR, 'desktop-17-print-preview-struk.png'), fullPage: true }); console.log('ok print preview');
      await page.pdf({ path: path.join(DIR, 'struk-print-preview-chrome.pdf'), format: 'A4', printBackground: true });
      await page.emulateMediaType(null);
      // PDF jsPDF
      fs.readdirSync(DL).forEach((f) => fs.unlinkSync(path.join(DL, f)));
      await page.click('#pdf-btn');
      let f = null;
      for (let i = 0; i < 40 && !f; i++) { await sleep(150); f = fs.readdirSync(DL).find((x) => x.endsWith('.pdf')); }
      if (f) {
        const target = path.join(DIR, 'struk-contoh-jspdf.pdf');
        fs.copyFileSync(path.join(DL, f), target);
        const viewer = await browser.newPage();
        await viewer.setViewport({ width: 900, height: 1000 });
        await viewer.goto('file:///' + target.replace(/\\/g, '/'), { waitUntil: 'networkidle0' });
        await sleep(2500);
        await viewer.screenshot({ path: path.join(DIR, 'desktop-18-struk-pdf-jspdf.png') }); console.log('ok pdf');
        await viewer.close();
      } else console.log('PDF tidak terunduh');
    }
  }
  fs.rmSync(DL, { recursive: true, force: true });
  await page.evaluate(() => localStorage.clear());
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})().catch((e) => { console.error('CRASH', e); process.exit(1); });
