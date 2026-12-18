/* Pengujian E2E Tahap 2 FikriPay — pembayaran, persistensi, riwayat, struk.
 * Skenario 1–7 sesuai permintaan review Tahap 2.
 * Jalankan: node tests/tahap2.e2e.js   (lihat tests/README.md) */
'use strict';
const fs = require('fs');
const path = require('path');
const { URL, OUT, launch, sleep, reporter, helpers, collectErrors } = require('./lib');

const R = reporter('tahap2');
const check = R.check;
const DL = path.join(OUT, 'downloads');
fs.mkdirSync(DL, { recursive: true });

(async () => {
  const browser = await launch();
  const page = await browser.newPage();
  const errors = collectErrors(page);
  const H = helpers(page);
  const { text, type, exists, storage } = H;
  await page.setViewport({ width: 1440, height: 900 });
  const cdp = await page.createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL });

  await page.goto(URL, { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle0' });

  const txCount = () => page.evaluate(() => JSON.parse(localStorage.getItem('fp_transactions') || '[]').length);
  const closeModal = async () => { if (await exists('#modal-root:not([hidden]) .modal')) { await page.keyboard.press('Escape'); await sleep(100); } };
  const spendTotal = async () => { await H.go('#/beranda'); return text('.spend-total'); };

  /** Pilih metode di checkout lalu lanjut ke instruksi. */
  async function chooseMethod(method, bank) {
    await page.click('input[name="method"][value="' + method + '"]');
    if (bank) await page.click('[data-bank="' + bank + '"]');
    if (!(await page.$eval('#agree', (e) => e.checked))) await page.click('#agree');
    await page.click('#pay-now');
    await H.waitHash(/#\/pembayaran$/);
    await sleep(300);
  }
  /** Klik konfirmasi, ukur durasi proses sampai pindah ke struk. */
  async function confirmPay() {
    const t0 = Date.now();
    await page.click('#confirm-pay');
    await sleep(60);
    const loadingText = await text('#confirm-pay');
    const disabled = await page.$eval('#confirm-pay', (e) => e.disabled).catch(() => null);
    const ok = await H.waitHash(/#\/struk\//, 6000);
    const ms = Date.now() - t0;
    await sleep(250);
    return { loadingText, disabled, ok, ms };
  }
  async function checkBill(cat, id) {
    await H.go('#/tagihan/' + cat);
    await type('#bill-id', id);
    await page.click('#check-btn');
    await sleep(1700);
  }

  /* ================= SKENARIO 1: PLN via VA BCA ================= */
  const spendBefore = await spendTotal();
  await checkBill('pln', '123456789012');
  await page.click('#to-checkout'); await sleep(200);
  check('S1 Checkout PLN total Rp252.500', (await text('.sticky-aside .total-row .v')) === 'Rp252.500');
  await chooseMethod('va', 'BCA');
  const va1 = await page.$eval('#pay-code', (e) => e.dataset.raw);
  check('S1 VA BCA 16 digit, prefix bank 39001', /^39001\d{11}$/.test(va1), va1);
  check('S1 VA ditampilkan berkelompok 4 digit', /^\d{4}( \d{4}){3}$/.test(await text('#pay-code')), await text('#pay-code'));
  check('S1 Badge Menunggu Pembayaran', ((await text('#pay-badge')) || '').includes('Menunggu'));
  check('S1 Countdown VA (24 jam) berjalan', /^2[34]:\d\d:\d\d$/.test(await text('#countdown')), await text('#countdown'));
  check('S1 Instruksi tanpa label "Tahap 1"', !((await text('main')) || '').includes('Tahap 1'));
  await page.click('#copy-code'); await sleep(150);
  check('S1 Tombol salin VA → toast disalin', ((await text('#toast-region')) || '').includes('disalin'), await text('#toast-region'));
  check('S1 Label tombol berubah "Tersalin"', ((await text('#copy-code')) || '').includes('Tersalin'));
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(300);
  check('S1 Refresh: nomor VA sama', (await page.$eval('#pay-code', (e) => e.dataset.raw)) === va1);
  const p1 = await confirmPay();
  check('S1 Loading "Memproses pembayaran..." + tombol nonaktif', (p1.loadingText || '').includes('Memproses pembayaran') && p1.disabled === true, p1.loadingText);
  check('S1 Durasi proses 800–1500 ms (+overhead)', p1.ok && p1.ms >= 800 && p1.ms < 2300, p1.ms + 'ms');
  check('S1 Modal sukses tampil', ((await text('#modal-title')) || '') === 'Pembayaran Berhasil');
  check('S1 Modal: total Rp252.500 & fokus di dalam modal', ((await text('.modal-amount')) || '') === 'Rp252.500' && await page.evaluate(() => !!document.activeElement.closest('.modal')));
  await page.click('.modal .btn-primary'); await sleep(150);
  const id1 = decodeURIComponent((await page.url()).split('#/struk/')[1] || '');
  check('S1 ID transaksi format FKP-YYYYMMDD-NNNN', /^FKP-\d{8}-\d{4}$/.test(id1), id1);
  const rc1 = (await text('.receipt')) || '';
  check('S1 Struk: total, VA, status Berhasil', rc1.includes('Rp252.500') && rc1.includes('Nomor Virtual Account') && rc1.includes('Virtual Account BCA') && rc1.includes('Berhasil'));
  const paid1 = await storage('fp_paid_status');
  check('S1 Status lunas tersimpan (bill:pln:123456789012)', paid1 && paid1['bill:pln:123456789012'] === id1);
  check('S1 Riwayat bertambah jadi 11', (await txCount()) === 11);
  check('S1 Checkout aktif dihapus setelah sukses', (await storage('fp_checkout')) === null);
  await checkBill('pln', '123456789012');
  check('S1 Tagihan kini Lunas, tidak bisa dibayar', !(await exists('#to-checkout')) && ((await text('#bill-summary')) || '').includes('sudah lunas'));
  check('S1 Membuat checkout untuk tagihan lunas ditolak', await page.evaluate(() => !FP.checkout.create({ type: 'bill', category: 'pln', id: '123456789012' }).ok));
  await H.go('#/beranda');
  check('S1 Transaksi terakhir di beranda = PLN Rp252.500', ((await text('.tx-list .tx-row')) || '').includes('Rp252.500'));
  const spendAfter = await spendTotal();
  const num = (s) => Number(String(s).replace(/\D/g, ''));
  check('S1 Total pengeluaran bulan ini bertambah Rp252.500', num(spendAfter) - num(spendBefore) === 252500, spendBefore + ' → ' + spendAfter);

  /* ================= SKENARIO 2: SPP cicilan 4 & 5 via QRIS ================= */
  await H.go('#/kuliah');
  await type('#tq', '231011401029'); await page.click('#tq-btn'); await sleep(1700);
  await page.click('#inst-4'); await page.click('#inst-5');
  await page.click('#spp-go'); await sleep(200);
  check('S2 Checkout SPP total Rp1.502.500', (await text('.sticky-aside .total-row .v')) === 'Rp1.502.500');
  await chooseMethod('qris');
  await page.waitForSelector('#qr-box[data-engine]', { timeout: 5000 }).catch(() => null);
  check('S2 QR dirender QRCode.js', (await page.$eval('#qr-box', (e) => e.dataset.engine).catch(() => null)) === 'qrcodejs');
  check('S2 QR bertanda SIMULASI', ((await text('.qr-frame')) || '').includes('KODE QR SIMULASI'));
  const cd0 = await text('#countdown');
  check('S2 Countdown QRIS mulai 05:00', cd0 === '05:00' || cd0 === '04:59', cd0);
  const qr1 = await page.$eval('#pay-code', (e) => e.dataset.raw);
  await sleep(2600);
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(300);
  const cd1 = await text('#countdown');
  const secs = (s) => { const [m, x] = s.split(':').map(Number); return m * 60 + x; };
  check('S2 Refresh: countdown tetap akurat (tidak reset)', secs(cd1) <= 297 && secs(cd1) >= 290, cd0 + ' → ' + cd1);
  check('S2 Refresh: kode QR sama', (await page.$eval('#pay-code', (e) => e.dataset.raw)) === qr1);
  const p2 = await confirmPay();
  check('S2 Pembayaran QRIS berhasil → struk', p2.ok);
  await closeModal();
  check('S2 Struk total Rp1.502.500 metode QRIS', ((await text('.receipt')) || '').includes('Rp1.502.500') && ((await text('.receipt')) || '').includes('QRIS'));
  await H.go('#/kuliah');
  await type('#tq', '231011401029'); await page.click('#tq-btn'); await sleep(1700);
  const prog = (await text('#spp-progress')) || '';
  check('S2 Progress 5 dari 8 / 62,5%', prog.includes('5 dari 8') && prog.includes('62,5%'), prog);
  check('S2 Sisa tagihan Rp2.250.000', ((await text('#spp-stats')) || '').includes('Rp2.250.000'));
  check('S2 Cicilan 4 & 5 kini Lunas (disabled)', await page.$eval('#inst-4', (e) => e.disabled) && await page.$eval('#inst-5', (e) => e.disabled));
  await page.click('#sel-all');
  check('S2 Pilih semua = 3 sisa (Rp2.252.500)', (await page.$$eval('#spp-rows input:checked', (a) => a.length)) === 3 && (await text('#spp-summary .total-row .v')) === 'Rp2.252.500');
  check('S2 Checkout cicilan 4 lagi ditolak', await page.evaluate(() => !FP.checkout.create({ type: 'spp', nim: '231011401029', installments: [4] }).ok));

  /* ================= SKENARIO 3: Pulsa Telkomsel 50.000 via Teller ================= */
  await H.go('#/pulsa');
  await type('#phone', '081234567890');
  await page.click('[data-nominal="50000"]');
  await page.click('#topup-go'); await sleep(200);
  check('S3 Checkout pulsa total Rp51.500', (await text('.sticky-aside .total-row .v')) === 'Rp51.500');
  await chooseMethod('teller');
  const tc = await page.$eval('#pay-code', (e) => e.dataset.raw);
  check('S3 Kode kasir unik format FPK####XXXXX', /^FPK\d{4}[A-Z2-9]{5}$/.test(tc), tc);
  check('S3 Kode tampil FPK-####-XXXXX', /^FPK-\d{4}-[A-Z2-9]{5}$/.test(await text('#pay-code')));
  check('S3 Daftar 3 lokasi kasir', (await page.$$('.location')).length === 3);
  await page.click('#copy-code'); await sleep(150);
  check('S3 Salin kode pembayaran', ((await text('#toast-region')) || '').includes('Kode Pembayaran disalin'));
  const p3 = await confirmPay();
  await closeModal();
  const rc3 = (await text('.receipt')) || '';
  check('S3 Pulsa via Teller berhasil Rp51.500', p3.ok && rc3.includes('Rp51.500') && rc3.includes('Teller / Kasir') && rc3.includes('Pulsa Telkomsel Rp50.000'));

  /* ================= SKENARIO 4: PDAM, Internet, Seminar, Kode, Paket Data ================= */
  const s4 = [
    { name: 'PDAM 11223344 via VA BNI', setup: async () => { await checkBill('pdam', '11223344'); await page.click('#to-checkout'); }, method: ['va', 'BNI'], total: 'Rp127.500', paidKey: 'bill:pdam:11223344' },
    { name: 'Internet 1122334455 via QRIS', setup: async () => { await checkBill('internet', '1122334455'); await page.click('#to-checkout'); }, method: ['qris'], total: 'Rp352.500', paidKey: 'bill:internet:1122334455' },
    { name: 'Seminar SEM2026WEB01 via Teller', setup: async () => { await H.go('#/tagihan/seminar'); await type('#bill-id', 'SEM2026WEB01'); await page.click('#check-btn'); await sleep(1700); await page.click('#to-checkout'); }, method: ['teller'], total: 'Rp152.500', paidKey: 'bill:seminar:SEM2026WEB01' },
    { name: 'Kode UTS 986248962486438 via VA Mandiri', setup: async () => { await H.go('#/kuliah/kode'); await type('#tq', '986248962486438'); await page.click('#tq-btn'); await sleep(1700); await page.click('#code-go'); }, method: ['va', 'MANDIRI'], total: 'Rp352.500', paidKey: 'code:986248962486438' },
    { name: 'Paket Data Telkomsel 15 GB via VA BRI', setup: async () => { await H.go('#/pulsa/data'); await type('#phone', '081234567890'); await page.click('[data-pkg="tsel-2"]'); await page.click('#topup-go'); }, method: ['va', 'BRI'], total: 'Rp86.500', paidKey: null }
  ];
  for (const c of s4) {
    await c.setup(); await sleep(250);
    const tot = await text('.sticky-aside .total-row .v');
    await chooseMethod(...c.method);
    const r = await confirmPay();
    await closeModal();
    const paid = await storage('fp_paid_status');
    check('S4 ' + c.name + ' → ' + c.total, r.ok && tot === c.total && ((await text('.receipt')) || '').includes(c.total) && (!c.paidKey || !!paid[c.paidKey]), tot);
  }
  await checkBill('pdam', '11223344');
  check('S4 PDAM kini lunas', !(await exists('#to-checkout')));
  await H.go('#/kuliah/kode'); await type('#tq', '986248962486438'); await page.click('#tq-btn'); await sleep(1700);
  check('S4 Kode UTS kini Lunas', !(await exists('#code-go')) && ((await text('#tuition-result')) || '').includes('| Lunas'));
  const allTx = await storage('fp_transactions');
  const vaTx = allTx.filter((t) => t.method === 'va' && t.paymentCode);
  const prefixOk = vaTx.every((t) => t.paymentCode.startsWith({ BCA: '39001', BNI: '98808', MANDIRI: '89508', BRI: '26215' }[t.bank]));
  const codes = allTx.map((t) => t.paymentCode).filter(Boolean);
  check('S4 Prefix VA sesuai bank (BCA/BNI/Mandiri/BRI)', vaTx.length === 4 && prefixOk, vaTx.map((t) => t.bank + ':' + t.paymentCode).join(', '));
  check('S4 Semua kode pembayaran unik', new Set(codes).size === codes.length && codes.length === 8, codes.length + ' kode');
  check('S4 Semua ID transaksi unik', new Set(allTx.map((t) => t.id)).size === allTx.length);

  /* ================= SKENARIO 5: expired, refresh, double click, batal, ganti metode, lunas ================= */
  // 5a QRIS kedaluwarsa saat halaman terbuka
  await checkBill('pln', '234567890123'); await page.click('#to-checkout'); await sleep(200);
  await chooseMethod('qris');
  const oldQr = await page.$eval('#pay-code', (e) => e.dataset.raw);
  await page.evaluate(() => { const c = JSON.parse(localStorage.getItem('fp_checkout')); c.payment.expiresAt = Date.now() + 2500; localStorage.setItem('fp_checkout', JSON.stringify(c)); });
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(3300);
  check('S5 QRIS kedaluwarsa: badge Kedaluwarsa + 00:00', ((await text('#pay-badge')) || '').includes('Kedaluwarsa') && (await text('#countdown')) === '00:00');
  check('S5 QRIS kedaluwarsa: tombol bayar nonaktif + overlay', await page.$eval('#confirm-pay', (e) => e.disabled) && await page.$eval('#qr-expired', (e) => !e.hidden));
  const cnt5 = await txCount();
  const forced = await page.evaluate(() => FP.payment.process(JSON.parse(localStorage.getItem('fp_checkout')).id));
  check('S5 Proses paksa setelah kedaluwarsa ditolak (expired)', !forced.ok && forced.code === 'expired' && (await txCount()) === cnt5, forced.code);
  await page.click('#renew'); await sleep(400);
  const newQr = await page.$eval('#pay-code', (e) => e.dataset.raw);
  check('S5 Buat QR baru: kode baru, timer 05:00, tombol aktif', newQr !== oldQr && ['05:00', '04:59'].includes(await text('#countdown')) && !(await page.$eval('#confirm-pay', (e) => e.disabled)), oldQr + ' → ' + newQr);
  // 5b kedaluwarsa saat dibuka ulang
  await page.evaluate(() => { const c = JSON.parse(localStorage.getItem('fp_checkout')); c.payment.expiresAt = Date.now() - 1000; localStorage.setItem('fp_checkout', JSON.stringify(c)); });
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(300);
  check('S5 Dibuka ulang setelah lewat batas → langsung kedaluwarsa', ((await text('#pay-alert')) || '').includes('Waktu pembayaran habis'));
  // 5c manipulasi waktu berakhir diperpanjang → sesi dibuat ulang
  await page.evaluate(() => { const c = JSON.parse(localStorage.getItem('fp_checkout')); c.payment.expiresAt = Date.now() + 3600000; localStorage.setItem('fp_checkout', JSON.stringify(c)); });
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(300);
  check('S5 Manipulasi expiresAt (1 jam) ditolak → sesi 5 menit baru', secs(await text('#countdown')) <= 300);
  // 5d ganti metode: QRIS → VA BCA → kode berubah; kembali ke metode sama mempertahankan sesi
  const qrBefore = await page.$eval('#pay-code', (e) => e.dataset.raw);
  await page.click('#change-method'); await H.waitHash(/#\/checkout$/); await sleep(200);
  check('S5 Ganti metode → checkout dengan metode terpilih', await page.$eval('input[name="method"][value="qris"]', (e) => e.checked));
  await chooseMethod('qris');
  check('S5 Pilih metode sama → sesi QR dipertahankan', (await page.$eval('#pay-code', (e) => e.dataset.raw)) === qrBefore);
  await page.click('#change-method'); await H.waitHash(/#\/checkout$/); await sleep(200);
  await chooseMethod('va', 'BCA');
  const vaNow = await page.$eval('#pay-code', (e) => e.dataset.raw);
  check('S5 Ganti ke VA BCA → nomor VA baru, QR lama batal', /^39001/.test(vaNow) && !(await exists('#qr-box')) && (await storage('fp_checkout')).payment.method === 'va');
  // 5e refresh ketika proses berjalan → tidak ada transaksi setengah jadi
  const cntE = await txCount();
  await page.click('#confirm-pay'); await sleep(200);
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(1800);
  check('S5 Refresh saat memproses: tidak ada transaksi tersimpan', (await txCount()) === cntE && !!(await storage('fp_checkout')));
  // 5f klik ganda
  await page.evaluate(() => { const b = document.querySelector('#confirm-pay'); b.click(); b.click(); b.click(); });
  const dbl = await page.evaluate(() => { const id = JSON.parse(localStorage.getItem('fp_checkout') || 'null'); return id ? Promise.all([FP.payment.process(id.id), FP.payment.process(id.id)]).then((r) => r.map((x) => x.ok)) : null; });
  await H.waitHash(/#\/struk\//, 6000); await sleep(300); await closeModal();
  check('S5 Klik ganda/tiga kali → hanya 1 transaksi', (await txCount()) === cntE + 1, 'process paralel: ' + JSON.stringify(dbl));
  const ids = (await storage('fp_transactions')).map((t) => t.id);
  check('S5 Tidak ada ID transaksi ganda', new Set(ids).size === ids.length);
  // 5g pembatalan
  await checkBill('pln', '567890123456'); await page.click('#to-checkout'); await sleep(200);
  await chooseMethod('teller');
  await page.click('#cancel-pay'); await sleep(150);
  check('S5 Batal: dialog konfirmasi', ((await text('#modal-title')) || '').includes('Batalkan pembayaran'));
  await page.click('.modal .btn-danger');
  await H.waitHash(/#\/tagihan\/pln$/); await sleep(200);
  check('S5 Batal: kembali ke asal, checkout dihapus', (await storage('fp_checkout')) === null);
  check('S5 Batal: toast "Pembayaran dibatalkan." tetap tampil setelah pindah halaman', ((await text('#toast-region')) || '').includes('Pembayaran dibatalkan'));
  await checkBill('pln', '567890123456');
  check('S5 Batal: tagihan tetap belum lunas', await exists('#to-checkout'));
  // 5h checkout tidak valid: tagihan dilunasi di "tab lain" saat halaman instruksi terbuka
  await page.click('#to-checkout'); await sleep(200);
  await chooseMethod('va', 'BRI');
  const cntH = await txCount();
  await page.evaluate(() => { const m = JSON.parse(localStorage.getItem('fp_paid_status') || '{}'); m['bill:pln:567890123456'] = 'TAB-LAIN'; localStorage.setItem('fp_paid_status', JSON.stringify(m)); });
  await page.click('#confirm-pay'); await sleep(2000);
  check('S5 Validasi ulang sebelum simpan: ditolak karena sudah lunas', (await txCount()) === cntH && ((await text('main')) || '').includes('Checkout tidak lagi berlaku'));
  // 5i data checkout palsu untuk tagihan lunas
  await page.evaluate(() => localStorage.setItem('fp_checkout', JSON.stringify({ id: 'CO-PALSU', ref: { type: 'bill', category: 'pln', id: '456789012345' }, method: 'va', bank: 'BCA' })));
  await H.go('#/pembayaran');
  check('S5 Checkout palsu untuk tagihan lunas ditolak', ((await text('main')) || '').includes('sudah lunas') && (await storage('fp_checkout')) === null);
  await H.go('#/pembayaran');
  check('S5 Instruksi tanpa checkout → empty state', ((await text('main')) || '').includes('Belum ada transaksi untuk dibayar'));
  // 5j kegagalan penyimpanan: commit atomik + rollback
  await checkBill('pln', '345678901234'); await page.click('#to-checkout'); await sleep(200);
  await chooseMethod('va', 'BCA');
  for (const failKey of ['fp_paid_status', 'fp_transactions']) {
    const before = await page.evaluate(() => [localStorage.getItem('fp_transactions'), localStorage.getItem('fp_paid_status')]);
    await page.evaluate((k) => {
      window.__origSet = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, val) { if (key === k) throw new DOMException('QuotaExceededError', 'QuotaExceededError'); return window.__origSet.call(this, key, val); };
    }, failKey);
    await page.click('#confirm-pay'); await sleep(2000);
    const after = await page.evaluate(() => [localStorage.getItem('fp_transactions'), localStorage.getItem('fp_paid_status')]);
    await page.evaluate(() => { Storage.prototype.setItem = window.__origSet; });
    check('S5 Gagal simpan (' + failKey + '): riwayat & status lunas tidak berubah (rollback)', before[0] === after[0] && before[1] === after[1]);
    check('S5 Gagal simpan (' + failKey + '): pesan error + tetap di instruksi', ((await text('#pay-alert')) || '').includes('belum tersimpan') && (await page.url()).endsWith('#/pembayaran') && !(await page.$eval('#confirm-pay', (e) => e.disabled)));
  }
  const rj = await confirmPay(); await closeModal();
  check('S5 Setelah penyimpanan pulih, pembayaran berhasil sekali', rj.ok && (await storage('fp_paid_status'))['bill:pln:345678901234']);

  /* ================= SKENARIO 6: riwayat, grafik, struk, PDF, cetak, persistensi ================= */
  const total6 = await txCount();
  await H.go('#/riwayat');
  check('S6 Riwayat menampilkan semua transaksi (' + total6 + ')', ((await text('.table-foot-left')) || '').includes('dari ' + total6));
  check('S6 Transaksi terbaru di baris pertama', ((await text('.table tbody tr')) || '').includes('Listrik PLN'));
  await page.select('#f-method', 'teller'); await sleep(100);
  const tellerCount = (await storage('fp_transactions')).filter((t) => t.method === 'teller').length;
  check('S6 Filter metode Teller', ((await text('.table-foot-left')) || '').includes('dari ' + tellerCount), tellerCount);
  await page.click('#f-reset'); await sleep(100);
  await page.type('#f-q', tc); await sleep(400);
  check('S6 Cari berdasarkan kode pembayaran kasir', ((await text('.table-foot-left')) || '').includes('dari 1'));
  await page.click('#f-reset'); await sleep(100);
  await page.select('#f-service', 'kuliah'); await sleep(100);
  check('S6 Filter layanan kuliah (4 seed + 2 baru)', ((await text('.table-foot-left')) || '').includes('dari 6'));
  await page.click('#f-reset'); await sleep(100);
  const statTotal = (await storage('fp_transactions')).reduce((a, t) => a + t.items.reduce((x, i) => x + i.amount, 0) + t.admin, 0);
  check('S6 Kartu Total Pengeluaran = jumlah transaksi', ((await text('.stats')) || '').includes('Rp' + statTotal.toLocaleString('id-ID')), statTotal);
  const cap = (await page.$eval('#chart-box figcaption, .chart figcaption', (e) => e.textContent).catch(() => '')) || '';
  check('S6 Grafik riwayat memuat bulan ini', /Des: Rp[\d.]+/.test(cap), cap.slice(-60));
  await page.click('.table tbody a.link-btn'); await sleep(250);
  check('S6 Struk dibuka ulang dari riwayat', (await page.url()).includes('#/struk/FKP-') && !(await exists('#modal-root:not([hidden])')));
  // Cetak
  await page.evaluate(() => { window.__prints = 0; window.print = () => { window.__prints++; }; });
  await page.click('#print-btn');
  check('S6 Cetak Struk memanggil window.print()', (await page.evaluate(() => window.__prints)) === 1);
  await page.emulateMediaType('print');
  const vis = await page.evaluate(() => ({
    header: getComputedStyle(document.querySelector('.site-header')).display,
    hero: getComputedStyle(document.querySelector('.receipt-hero')).display,
    actions: getComputedStyle(document.querySelector('.receipt-actions')).display,
    footer: getComputedStyle(document.querySelector('.site-footer')).display,
    area: getComputedStyle(document.querySelector('.print-area')).visibility,
    after: getComputedStyle(document.querySelector('.after-actions')).display
  }));
  check('S6 Print CSS: hanya area struk terlihat', vis.header === 'none' && vis.footer === 'none' && vis.hero === 'none' && vis.actions === 'none' && vis.after === 'none' && vis.area === 'visible', JSON.stringify(vis));
  await page.pdf({ path: path.join(OUT, 'print-preview.pdf'), format: 'A4', printBackground: true });
  check('S6 Print preview (PDF Chrome) dibuat', fs.statSync(path.join(OUT, 'print-preview.pdf')).size > 2000);
  await page.emulateMediaType(null);
  // Unduh PDF jsPDF
  fs.readdirSync(DL).forEach((f) => fs.unlinkSync(path.join(DL, f)));
  const rid = decodeURIComponent((await page.url()).split('#/struk/')[1]);
  await page.click('#pdf-btn');
  let pdfFile = null;
  for (let i = 0; i < 40 && !pdfFile; i++) { await sleep(150); pdfFile = fs.readdirSync(DL).find((f) => f.endsWith('.pdf')); }
  const pdfBuf = pdfFile ? fs.readFileSync(path.join(DL, pdfFile)) : Buffer.alloc(0);
  check('S6 Unduh PDF (jsPDF) menghasilkan file PDF', pdfFile === 'Struk-FikriPay-' + rid + '.pdf' && pdfBuf.slice(0, 4).toString() === '%PDF' && pdfBuf.length > 2000, pdfFile + ' ' + pdfBuf.length + 'B');
  check('S6 Toast unduh PDF', ((await text('#toast-region')) || '').includes('Struk PDF diunduh'));
  // Hapus riwayat: status lunas tetap
  await H.go('#/riwayat');
  await page.click('#clear-history'); await sleep(100); await page.click('.modal .btn-danger'); await sleep(150);
  check('S6 Hapus riwayat → kosong', (await txCount()) === 0);
  await checkBill('pln', '123456789012');
  check('S6 Setelah hapus riwayat, PLN tetap lunas', !(await exists('#to-checkout')));
  await H.go('#/kuliah'); await type('#tq', '231011401029'); await page.click('#tq-btn'); await sleep(1700);
  check('S6 Setelah hapus riwayat, progress SPP tetap 5/8', ((await text('#spp-progress')) || '').includes('5 dari 8'));
  await H.go('#/beranda');
  check('S6 Beranda: transaksi terakhir kosong, grafik Rp0', ((await text('.home-bottom')) || '').includes('Belum ada transaksi') && (await text('.spend-total')) === 'Rp0');
  // Persistensi setelah refresh
  await page.reload({ waitUntil: 'networkidle0' });
  check('S6 Refresh: riwayat tetap kosong (tidak di-seed ulang)', (await txCount()) === 0);
  await checkBill('internet', '1122334455');
  check('S6 Refresh: status lunas Internet tetap', !(await exists('#to-checkout')));
  // Bayar lagi setelah hapus riwayat → muncul di riwayat & grafik
  await checkBill('pln', '98765432'); await page.click('#to-checkout'); await sleep(200);
  await chooseMethod('qris');
  await confirmPay(); await closeModal();
  await H.go('#/riwayat');
  check('S6 Transaksi baru setelah hapus riwayat tercatat (1)', ((await text('.table-foot-left')) || '').includes('dari 1'));
  await page.reload({ waitUntil: 'networkidle0' });
  check('S6 Refresh: transaksi baru tetap ada', (await txCount()) === 1);

  /* ---------- Fallback PDF bila jsPDF gagal dimuat (CDN & lokal diblokir) ---------- */
  const p2page = await browser.newPage();
  await p2page.setViewport({ width: 1440, height: 900 });
  await p2page.setRequestInterception(true);
  p2page.on('request', (rq) => (/cdnjs\.cloudflare\.com/.test(rq.url()) ? rq.abort() : rq.continue()));
  await p2page.evaluateOnNewDocument(() => {
    const orig = Node.prototype.appendChild;
    Node.prototype.appendChild = function (n) {
      if (n && n.tagName === 'SCRIPT' && /assets\/vendor\//.test(n.src)) { setTimeout(() => n.onerror && n.onerror(new Event('error')), 10); return n; }
      return orig.call(this, n);
    };
  });
  const rid2 = (await storage('fp_transactions'))[0].id;
  await p2page.goto(URL + '#/struk/' + rid2, { waitUntil: 'networkidle0' });
  await p2page.evaluate(() => { window.__prints = 0; window.print = () => { window.__prints++; }; });
  check('S6 Fallback: jsPDF tidak tersedia', await p2page.evaluate(() => !window.jspdf));
  await p2page.click('#pdf-btn'); await sleep(400);
  const fbTitle = await p2page.$eval('#modal-title', (e) => e.textContent).catch(() => '');
  check('S6 Fallback: dialog "PDF tidak dapat dibuat"', fbTitle === 'PDF tidak dapat dibuat');
  await p2page.click('.modal .btn-primary'); await sleep(100);
  check('S6 Fallback: tombol Cetak / Simpan PDF memanggil window.print()', (await p2page.evaluate(() => window.__prints)) === 1);
  // QR fallback ketika QRCode.js juga tidak tersedia
  await p2page.evaluate(() => { localStorage.setItem('fp_checkout', JSON.stringify({ id: 'CO-FB', createdAt: new Date().toISOString(), ref: { type: 'bill', category: 'pdam', id: '5566778899' }, method: 'qris', bank: null })); });
  await p2page.goto(URL + '#/pembayaran', { waitUntil: 'networkidle0' }); await sleep(600);
  check('S6 Fallback: QR placeholder SVG bila QRCode.js gagal', (await p2page.$eval('#qr-box', (e) => e.dataset.engine).catch(() => null)) === 'fallback' && await p2page.$eval('#qr-box svg', () => true).catch(() => false));
  await p2page.evaluate(() => localStorage.removeItem('fp_checkout'));
  await p2page.close();

  /* ---------- Toast saat pindah halaman ---------- */
  await checkBill('pdam', '5566778899');
  check('Toast "Tagihan ditemukan" muncul', ((await text('#toast-region')) || '').includes('Tagihan ditemukan'));
  await page.click('#to-checkout'); await sleep(250);
  check('Toast halaman sebelumnya dihapus saat pindah halaman', !((await text('#toast-region')) || '').includes('Tagihan ditemukan'));
  await page.evaluate(() => FP.checkout.clear());

  check('Tidak ada error console / request gagal (suite utama)', errors.length === 0, errors.join(' | '));

  /* ================= SKENARIO 7: semua halaman 1440/768/390 × terang/gelap ================= */
  // Siapkan checkout aktif untuk halaman checkout & instruksi
  await page.evaluate(() => FP.checkout.create({ type: 'bill', category: 'pdam', id: '5566778899' }));
  await page.evaluate(() => FP.checkout.setMethod('qris', null));
  const lastId = (await storage('fp_transactions'))[0].id;
  const pages = ['beranda', 'tagihan/pln', 'kuliah', 'kuliah/kode', 'pulsa', 'pulsa/data', 'checkout', 'pembayaran', 'struk/' + lastId, 'riwayat', 'bantuan', 'halaman-tidak-ada'];
  const errs7 = collectErrors(page);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => localStorage.setItem('fp_theme', t), theme);
    await page.reload({ waitUntil: 'networkidle0' });   // goto hash-saja tidak memuat ulang dokumen → tema diterapkan saat reload
    for (const [w, h] of [[1440, 900], [768, 1024], [390, 844]]) {
      await page.setViewport({ width: w, height: h });
      for (const v of pages) {
        await page.goto(URL + '#/' + v, { waitUntil: 'networkidle0' }); await sleep(120);
        const m = await page.evaluate(() => ({ ov: document.documentElement.scrollWidth - window.innerWidth, theme: document.documentElement.getAttribute('data-theme'), h1: !!document.querySelector('main h1, main h2, main h3') }));
        check('S7 ' + v.split('/')[0] + (v.includes('/') && !v.startsWith('struk') ? '/' + v.split('/')[1] : '') + ' @' + w + ' ' + theme, m.ov <= 0 && m.theme === theme && m.h1, 'overflow=' + m.ov + ' theme=' + m.theme + ' h=' + m.h1);
      }
    }
  }
  // Kartu cicilan SPP di mobile
  await page.setViewport({ width: 390, height: 844 });
  await page.goto(URL + '#/kuliah', { waitUntil: 'networkidle0' });
  await type('#tq', '231011401029'); await page.click('#tq-btn'); await sleep(1700);
  const sppm = await page.evaluate(() => {
    const wrap = document.querySelector('.sppt-wrap');
    const badges = Array.from(document.querySelectorAll('#spp-rows .badge'));
    return { scroll: wrap.scrollWidth - wrap.clientWidth, visible: badges.every((b) => b.getBoundingClientRect().right <= window.innerWidth), display: getComputedStyle(document.querySelector('#spp-rows tr')).display, label: getComputedStyle(document.querySelector('.sel-all-text')).display };
  });
  check('S7 SPP mobile: tampilan kartu tanpa geser, status terlihat', sppm.scroll <= 0 && sppm.visible && sppm.display === 'grid' && sppm.label !== 'none', JSON.stringify(sppm));
  await page.click('.sel-all-text'); await sleep(100);
  check('S7 SPP mobile: label "Pilih semua" berfungsi', (await page.$$eval('#spp-rows input:checked', (a) => a.length)) === 3);
  const toastPos = await page.evaluate(() => { FP.ui.toast('uji posisi', 'info', 1000); const r = document.querySelector('#toast-region').getBoundingClientRect(); const hd = document.querySelector('.site-header').getBoundingClientRect(); return { top: r.top, headerBottom: hd.bottom }; });
  check('S7 Toast mobile di atas, di bawah header', toastPos.top >= toastPos.headerBottom && toastPos.top < 200, JSON.stringify(toastPos));
  check('S7 Tidak ada error console di semua halaman/viewport', errs7.length === 0, errs7.join(' | '));

  await page.evaluate(() => FP.checkout.clear());
  await browser.close();
  R.finish();
})().catch((e) => { console.error('CRASH', e); process.exit(1); });
