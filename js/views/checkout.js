/* =========================================================================
 * FikriPay — views/checkout.js  (referensi 05-checkout, 06-payment, 07-receipt)
 *  - Checkout: ringkasan dari objek checkout tervalidasi, 3 metode, pilihan
 *    bank VA, checkbox konfirmasi, validasi sebelum lanjut, tombol Kembali.
 *  - Instruksi: nomor VA unik per bank / kode kasir unik (+ tombol salin) /
 *    QRIS simulasi, countdown berbasis waktu berakhir (akurat setelah refresh),
 *    status kedaluwarsa + buat kode baru, ganti metode, batal, dan tombol
 *    "Simulasikan Pembayaran Berhasil" (spinner 800–1500 ms, anti klik ganda).
 *  - Struk: dari transaksi tersimpan, modal sukses setelah bayar, cetak
 *    (window.print + CSS print hanya struk) dan unduh PDF (jsPDF, fallback cetak).
 * ========================================================================= */
FP.views = FP.views || {};

(function () {
  'use strict';
  const D = FP.data, U = FP.utils, UI = FP.ui, S = FP.storage, P = FP.payment;
  const esc = U.escapeHtml, icon = UI.icon;

  /** Tampilan bila tidak ada checkout aktif / checkout tidak lagi berlaku. */
  function noCheckout(main, reason) {
    main.innerHTML = '<div class="view">' +
      UI.pageHead({ crumbs: [{ label: 'Beranda', href: '#/beranda' }, { label: 'Pembayaran' }], title: 'Checkout Pembayaran', desc: 'Periksa rincian transaksi dan pilih metode pembayaran.' }) +
      '<div class="card">' + UI.emptyState({
        iconName: reason ? 'sync_problem' : 'shopping_cart',
        title: reason ? 'Checkout tidak lagi berlaku' : 'Belum ada transaksi untuk dibayar',
        text: reason ? reason + ' Silakan pilih ulang tagihan atau produk.' : 'Pilih tagihan, cicilan kuliah, atau produk pulsa terlebih dahulu.',
        actionHtml: '<div class="after-actions"><a class="btn btn-primary" href="#/tagihan">Bayar Tagihan</a><a class="btn btn-secondary" href="#/kuliah">Biaya Kuliah</a><a class="btn btn-secondary" href="#/pulsa">Pulsa &amp; Data</a></div>'
      }) + '</div></div>';
  }

  /** Bila sesi checkout ini sudah tercatat berhasil, arahkan ke struknya. */
  function redirectIfDone() {
    const done = P.completedTx();
    if (!done) return false;
    FP.checkout.clear();
    FP.app.navigate('#/struk/' + encodeURIComponent(done.id));
    return true;
  }

  function detailCard(co, titleIcon = 'receipt_long', title = 'Detail Transaksi') {
    return '<section class="card" aria-labelledby="dt-title">' +
      '<h2 class="card-title" id="dt-title" style="padding-bottom:16px;border-bottom:1px solid var(--border);margin-bottom:4px">' + icon(titleIcon) + esc(title) + '</h2>' +
      '<dl class="kv">' + co.details.map((d, i) => '<div class="kv-row"><dt>' + esc(d.label) + '</dt><dd>' +
        (i === 0 ? '<span style="display:inline-flex;align-items:center;gap:6px">' + UI.catIcon(co.category, 'sm') + esc(d.value) + '</span>' : esc(d.value)) + '</dd></div>').join('') + '</dl></section>';
  }

  function amountRows(co) {
    return '<dl class="kv compact">' + co.items.map((i) => '<div class="kv-row"><dt>' + esc(i.label) + '</dt><dd>' + U.rupiah(i.amount) + '</dd></div>').join('') +
      '<div class="kv-row"><dt>Biaya Admin</dt><dd>' + U.rupiah(co.admin) + '</dd></div></dl>';
  }

  /* =======================================================================
   * 05 — CHECKOUT
   * ===================================================================== */
  FP.views.checkout = {
    title: 'Checkout',
    nav: () => { const c = S.getCheckout(); return c && c.origin ? c.origin.nav : null; },
    render(main) {
      if (redirectIfDone()) return null;
      const cur = FP.checkout.current();
      if (!cur.ok) { noCheckout(main, cur.error === 'none' ? '' : cur.error); if (cur.error !== 'none') FP.checkout.clear(); return null; }
      const co = cur.value;
      const state = { method: co.method || null, bank: co.bank || null, agreed: false };

      main.innerHTML = '<div class="view">' +
        UI.pageHead({
          crumbs: [{ label: 'Beranda', href: '#/beranda' }, { label: co.origin.label, href: co.origin.route }, { label: 'Pembayaran' }],
          title: 'Checkout Pembayaran', desc: 'Periksa rincian transaksi dan pilih metode pembayaran.', aside: UI.stepper(2)
        }) +
        '<div class="layout-2 wide-aside">' +
          '<div style="display:grid;gap:24px">' + detailCard(co) +
            '<section class="card" aria-labelledby="pm-title">' +
              '<h2 class="card-title" id="pm-title" style="padding-bottom:16px;border-bottom:1px solid var(--border);margin-bottom:20px">' + icon('payments') + 'Metode Pembayaran</h2>' +
              '<div role="radiogroup" aria-labelledby="pm-title" aria-describedby="pm-msg" id="methods">' + Object.keys(D.METHODS).map((k) => methodBlock(k)).join('') + '</div>' +
              '<p class="field-msg" id="pm-msg" aria-live="polite" style="margin-top:10px"></p>' +
            '</section>' +
          '</div>' +
          '<aside class="card sticky-aside" aria-labelledby="rs-title">' +
            '<h2 class="card-title" id="rs-title" style="padding-bottom:16px;border-bottom:1px solid var(--border);margin-bottom:8px">' + icon('summarize') + 'Ringkasan Pembayaran</h2>' +
            amountRows(co) +
            '<div class="total-row" style="margin-bottom:16px"><span class="k">Total Pembayaran</span><span class="v">' + U.rupiah(co.total) + '</span></div>' +
            '<label class="check" style="margin-bottom:4px"><input type="checkbox" id="agree" aria-describedby="agree-msg"><span>Saya telah memeriksa dan memastikan detail transaksi benar.</span></label>' +
            '<p class="field-msg" id="agree-msg" aria-live="polite" style="margin-bottom:12px"></p>' +
            '<button class="btn btn-primary btn-block" type="button" id="pay-now">Bayar Sekarang ' + icon('arrow_forward') + '</button>' +
            '<a class="btn btn-soft btn-block" href="' + esc(co.origin.route) + '" style="margin-top:10px" id="co-back">Kembali</a>' +
            '<p class="sim-note">' + icon('verified_user') + 'Pembayaran ini hanya merupakan simulasi.</p>' +
          '</aside>' +
        '</div></div>';

      function methodBlock(k) {
        const m = D.METHODS[k];
        return '<div class="method" data-method-box="' + k + '">' +
          '<label class="method-head"><input type="radio" name="method" value="' + k + '">' +
          '<span><span class="method-name">' + esc(m.label) +
          (k === 'va' ? D.BANKS.map((b) => '<span class="bank-tag">' + esc(b.name) + '</span>').join('') : '') + '</span>' +
          '<span class="method-desc" style="display:block">' + esc(m.desc) + '</span></span>' +
          '<span class="method-ico">' + icon(m.icon) + '</span></label>' +
          (k === 'va' ? '<div class="bank-grid" id="bank-grid" role="radiogroup" aria-label="Pilih bank Virtual Account" hidden>' + D.BANKS.map((b) =>
            '<button type="button" class="bank-opt" role="radio" aria-checked="false" data-bank="' + b.code + '"><strong>' + esc(b.name) + '</strong><span>Virtual Account</span>' + icon('check_circle') + '</button>').join('') +
            '</div><p class="field-msg" id="bank-msg" style="padding:0 19px 12px" hidden></p>' : '') +
        '</div>';
      }

      const msg = main.querySelector('#pm-msg');
      const bankGrid = main.querySelector('#bank-grid');
      const bankMsg = main.querySelector('#bank-msg');

      function syncMethods() {
        main.querySelectorAll('[data-method-box]').forEach((box) => {
          const on = box.dataset.methodBox === state.method;
          box.classList.toggle('is-selected', on);
          box.querySelector('input').checked = on;
        });
        bankGrid.hidden = state.method !== 'va';
        bankMsg.hidden = state.method !== 'va' || !bankMsg.textContent;
        bankGrid.querySelectorAll('[data-bank]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.bank === state.bank)));
      }
      main.querySelectorAll('input[name="method"]').forEach((r) => r.addEventListener('change', () => {
        state.method = r.value;
        msg.textContent = ''; msg.className = 'field-msg';
        syncMethods();
      }));
      bankGrid.querySelectorAll('[data-bank]').forEach((b) => b.addEventListener('click', () => {
        state.bank = b.dataset.bank; bankMsg.textContent = ''; syncMethods();
      }));
      main.querySelector('#agree').addEventListener('change', (e) => {
        state.agreed = e.target.checked;
        if (state.agreed) { const m = main.querySelector('#agree-msg'); m.textContent = ''; m.className = 'field-msg'; }
      });

      main.querySelector('#pay-now').addEventListener('click', () => {
        // Validasi ulang checkout terhadap data terbaru (mis. tagihan sudah lunas di tab lain)
        const again = FP.checkout.current();
        if (!again.ok) { UI.toast(again.error === 'none' ? 'Checkout tidak ditemukan.' : again.error, 'error', 5000, { carry: true }); FP.app.render(); return; }
        const errors = [];
        if (!state.method) {
          msg.textContent = 'Pilih salah satu metode pembayaran terlebih dahulu.'; msg.className = 'field-msg is-error';
          errors.push(msg.textContent);
        } else if (state.method === 'va' && !state.bank) {
          bankMsg.textContent = 'Pilih bank untuk Virtual Account.'; bankMsg.className = 'field-msg is-error'; bankMsg.hidden = false;
          errors.push(bankMsg.textContent);
        }
        if (!state.agreed) {
          const m = main.querySelector('#agree-msg');
          m.textContent = 'Centang konfirmasi bahwa detail transaksi sudah benar.'; m.className = 'field-msg is-error';
          errors.push(m.textContent);
        }
        if (errors.length) {
          UI.toast(errors[0], 'error');
          const first = !state.method ? main.querySelector('input[name="method"]') : (state.method === 'va' && !state.bank) ? bankGrid.querySelector('[data-bank]') : main.querySelector('#agree');
          first.focus();
          return;
        }
        FP.checkout.setMethod(state.method, state.bank);   // metode berubah → sesi kode lama dibatalkan
        FP.app.navigate('#/pembayaran');
      });

      syncMethods();
      return null;
    }
  };

  /* =======================================================================
   * 06 — INSTRUKSI PEMBAYARAN
   * ===================================================================== */
  const TELLER_LOCATIONS = [
    { name: 'Kantor Layanan FikriPay Pamulang (Simulasi)', addr: 'Jl. Contoh Raya No. 1, Pamulang • 08.00–16.00 WIB' },
    { name: 'Gerai Mitra Kasir Serpong (Simulasi)', addr: 'Ruko Dummy Blok A3, Serpong • 09.00–21.00 WIB' },
    { name: 'Loket Kampus Contoh (Simulasi)', addr: 'Gedung Rektorat Lt. 1 • Senin–Jumat 08.00–15.00 WIB' }
  ];
  const STEPS = {
    va: ['Buka aplikasi mobile banking atau kunjungi ATM bank yang dipilih.', 'Pilih menu Transfer → Virtual Account.', 'Masukkan nomor Virtual Account yang tertera.', 'Periksa nama dan nominal, lalu konfirmasi pembayaran.'],
    qris: ['Buka aplikasi mobile banking atau dompet digital.', 'Pilih menu Scan QRIS.', 'Pindai kode QR simulasi.', 'Periksa nominal pembayaran, lalu konfirmasi.'],
    teller: ['Kunjungi salah satu lokasi kasir di bawah.', 'Sebutkan atau tunjukkan kode pembayaran kepada petugas.', 'Bayar sesuai total pembayaran.', 'Simpan bukti pembayaran dari kasir.']
  };
  const CODE_LABEL = { va: 'Nomor Virtual Account', teller: 'Kode Pembayaran', qris: 'Referensi QRIS' };

  /**
   * Pola QR pengganti (SVG) bila pustaka QRCode.js gagal dimuat dari CDN
   * maupun salinan lokal. Bukan QR yang dapat dipindai — hanya placeholder.
   */
  function fallbackQr(text) {
    const n = 25;
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    const next = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return h >>> 0; };
    let rects = '';
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        // Tiga "finder pattern" di sudut (zona 8×8 termasuk pemisah)
        const zone = (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8);
        let dark;
        if (zone) {
          const fx = x < 8 ? x : x - (n - 7), fy = y < 8 ? y : y - (n - 7);
          const inside = fx >= 0 && fx <= 6 && fy >= 0 && fy <= 6;
          dark = inside && (fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4));
        } else dark = (next() & 3) < 2;
        if (dark) rects += '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
      }
    }
    return '<svg viewBox="-2 -2 29 29" width="176" height="176" shape-rendering="crispEdges" aria-hidden="true"><rect x="-2" y="-2" width="29" height="29" fill="#fff"/><g fill="#0F172A">' + rects + '</g></svg>';
  }

  FP.views.payment = {
    title: 'Instruksi Pembayaran',
    nav: () => { const c = S.getCheckout(); return c && c.origin ? c.origin.nav : null; },
    render(main) {
      if (redirectIfDone()) return null;
      const cur = FP.checkout.current();
      if (!cur.ok) { noCheckout(main, cur.error === 'none' ? '' : cur.error); if (cur.error !== 'none') FP.checkout.clear(); return null; }
      if (!cur.value.method || (cur.value.method === 'va' && !cur.value.bank)) {
        UI.toast('Pilih metode pembayaran terlebih dahulu.', 'info', 3800, { carry: true });
        FP.app.navigate('#/checkout');
        return null;
      }
      let ses = P.ensureSession();
      if (!ses.ok) { noCheckout(main, ses.error); return null; }
      const co = ses.checkout;
      let p = ses.session;
      const m = D.METHODS[co.method];
      const bank = D.BANKS.find((b) => b.code === co.bank);
      const methodName = m.label + (bank ? ' ' + bank.name : '');
      let timer = null, busy = false;

      main.innerHTML = '<div class="view">' +
        UI.pageHead({
          crumbs: [{ label: 'Beranda', href: '#/beranda' }, { label: co.origin.label, href: co.origin.route }, { label: 'Pembayaran', href: '#/checkout' }, { label: 'Instruksi Pembayaran' }],
          title: 'Selesaikan Pembayaran', desc: 'Ikuti instruksi berikut untuk menyelesaikan transaksi.', aside: UI.stepper(2)
        }) +
        '<div class="layout-2 wide-aside">' +
          '<section class="card pay-card" id="pay-card" aria-labelledby="ins-title">' +
            '<h2 class="sr-only" id="ins-title">Instruksi ' + esc(methodName) + '</h2>' +
            '<div class="pay-tabs" aria-label="Metode pembayaran terpilih">' + Object.keys(D.METHODS).map((k) =>
              '<div class="pay-tab' + (k === co.method ? ' active' : ' locked') + '"' + (k === co.method ? ' aria-current="true"' : ' title="Gunakan tombol Ganti Metode Pembayaran"') + '>' + esc(D.METHODS[k].label) + '</div>').join('') + '</div>' +
            '<div class="pay-status"><span id="pay-badge"></span>' +
              '<div class="countdown"><small id="cd-label">' + (co.method === 'qris' ? 'Selesaikan pembayaran dalam' : 'Sisa waktu pembayaran') + '</small>' +
              '<strong id="countdown" role="timer" aria-live="off">--:--</strong>' +
              '<small id="cd-deadline"></small></div></div>' +
            '<div class="pay-center" id="pay-center"></div>' +
            '<div id="pay-alert" aria-live="assertive"></div>' +
            '<div class="steps-box"><h3>Cara Pembayaran</h3><ol>' + STEPS[co.method].map((s) => '<li>' + esc(s) + '</li>').join('') + '</ol>' +
              (co.method === 'teller' ? '<div class="location-list">' + TELLER_LOCATIONS.map((l) => '<div class="location">' + icon('location_on') + '<div><strong>' + esc(l.name) + '</strong><span>' + esc(l.addr) + '</span></div></div>').join('') + '</div>' : '') +
            '</div>' +
            '<div style="display:grid;gap:10px;margin-top:24px">' +
              '<button class="btn btn-primary btn-block" type="button" id="confirm-pay">' + icon('check_circle') + 'Simulasikan Pembayaran Berhasil</button>' +
              '<button class="btn btn-secondary btn-block" type="button" id="change-method">Ganti Metode Pembayaran</button>' +
              '<button class="btn btn-ghost btn-block" type="button" id="cancel-pay">Batalkan Pembayaran</button>' +
            '</div>' +
          '</section>' +
          '<aside style="display:grid;gap:24px" class="sticky-aside">' +
            '<section class="card" aria-labelledby="pd-title"><h2 class="card-title" id="pd-title" style="margin-bottom:8px">Detail Transaksi</h2>' +
              '<dl class="kv compact">' + co.details.slice(0, 4).map((d) => '<div class="kv-row"><dt>' + esc(d.label) + '</dt><dd>' + esc(d.value) + '</dd></div>').join('') +
              '<div class="kv-row"><dt>Metode Pembayaran</dt><dd>' + esc(methodName) + '</dd></div></dl>' +
              '<hr class="card-sep" style="margin:12px 0">' + amountRows(co) +
              '<div class="total-row"><span class="k">Total Pembayaran</span><span class="v" style="font-size:22px">' + U.rupiah(co.total) + '</span></div></section>' +
            '<div class="notice">' + icon('info') + '<span>Transaksi ini hanya merupakan simulasi. Nomor VA, kode kasir, dan QR tidak dapat dipakai untuk pembayaran sungguhan; tidak ada uang yang ditransfer atau dipotong.</span></div>' +
          '</aside>' +
        '</div></div>';

      const card = main.querySelector('#pay-card');
      const center = main.querySelector('#pay-center');
      const alertBox = main.querySelector('#pay-alert');
      const badgeEl = main.querySelector('#pay-badge');
      const cdEl = main.querySelector('#countdown');
      const confirmBtn = main.querySelector('#confirm-pay');
      const changeBtn = main.querySelector('#change-method');
      const cancelBtn = main.querySelector('#cancel-pay');

      /* ---------- Isi tengah: VA / QRIS / kasir ---------- */
      function codeLine() {
        return '<div class="code-line"><div class="code-box" id="pay-code" data-raw="' + esc(p.code) + '">' + esc(P.formatCode(p.method, p.code)) + '</div>' +
          '<button type="button" class="btn btn-soft copy-btn" id="copy-code" data-copy="' + esc(p.code) + '" aria-label="Salin ' + esc(CODE_LABEL[p.method]) + '">' + icon('content_copy') + '<span>Salin</span></button></div>';
      }
      function drawCenter() {
        let html;
        if (p.method === 'va') {
          html = '<span class="pill">' + icon('account_balance') + 'Virtual Account ' + esc(bank ? bank.name : '') + '</span>' +
            '<p class="muted small">Nomor Virtual Account</p>' + codeLine() +
            '<p class="muted xsmall">Nama penerima: FikriPay Simulasi • ' + esc(co.details[1] ? co.details[1].value : '') + '</p>';
        } else if (p.method === 'qris') {
          html = '<span class="pill">' + icon('qr_code_scanner') + 'QRIS FikriPay</span>' +
            '<div class="qr-frame"><div class="qr-box" id="qr-box" role="img" aria-label="Kode QR simulasi untuk pembayaran ' + esc(U.rupiah(co.total)) + '"></div>' +
            '<span class="qr-tag">KODE QR SIMULASI</span>' +
            '<div class="qr-expired" id="qr-expired" hidden>' + icon('timer_off') + '<span>QR kedaluwarsa</span></div></div>' +
            '<p class="muted xsmall">' + esc(CODE_LABEL.qris) + ': <span class="num" id="pay-code" data-raw="' + esc(p.code) + '">' + esc(p.code) + '</span></p>';
        } else {
          html = '<span class="pill">' + icon('storefront') + 'Teller / Kasir</span>' +
            '<p class="muted small">Kode Pembayaran</p>' + codeLine() +
            '<p class="muted xsmall">Tunjukkan kode ini kepada petugas kasir sebelum batas waktu.</p>';
        }
        center.innerHTML = html +
          '<p class="muted small" style="margin-top:8px">Total Pembayaran</p><p class="big-total">' + U.rupiah(co.total) + '</p>' +
          '<p class="muted small">No. Referensi: <strong class="num" id="pay-ref">' + esc(p.txId) + '</strong></p>';
        main.querySelector('#cd-deadline').textContent = 'Batas: ' + U.dateTimeShort(p.expiresAt) + ' WIB';
        if (p.method === 'qris') drawQr();
      }

      async function drawQr() {
        const box = main.querySelector('#qr-box');
        if (!box) return;
        box.innerHTML = '<span class="spinner spinner-lg" aria-hidden="true"></span>';
        const ok = await U.ensureLib(() => typeof window.QRCode === 'function', 'assets/vendor/qrcode.min.js');
        if (!document.contains(box)) return;
        box.innerHTML = '';
        if (ok) {
          try {
            new window.QRCode(box, { text: p.qrPayload || p.code, width: 176, height: 176, colorDark: '#0F172A', colorLight: '#FFFFFF', correctLevel: window.QRCode.CorrectLevel.M });
            box.title = '';
            box.dataset.engine = 'qrcodejs';
            return;
          } catch (e) { box.innerHTML = ''; }
        }
        box.innerHTML = fallbackQr(p.qrPayload || p.code);
        box.dataset.engine = 'fallback';
      }

      /* ---------- Status & countdown ---------- */
      let expiredShown = false;
      function applyState() {
        const expired = P.isExpired(p);
        cdEl.textContent = U.formatDuration(P.remaining(p));
        badgeEl.innerHTML = expired ? UI.badge('expired', true) : '<span class="badge badge-warning"><span class="dot" aria-hidden="true"></span>Menunggu Pembayaran</span>';
        card.classList.toggle('is-expired', expired);
        const qx = main.querySelector('#qr-expired');
        if (qx) qx.hidden = !expired;
        confirmBtn.disabled = expired || busy;
        if (expired && !expiredShown) {
          expiredShown = true;
          clearInterval(timer);
          const what = p.method === 'qris' ? 'Kode QR' : p.method === 'va' ? 'Nomor Virtual Account' : 'Kode pembayaran';
          alertBox.innerHTML = '<div class="notice err" role="alert" style="margin-bottom:20px">' + icon('timer_off') + '<div><strong>Waktu pembayaran habis</strong>' +
            esc(what) + ' ini sudah tidak berlaku dan tidak dapat diproses. Buat ' + (p.method === 'qris' ? 'kode QR' : 'kode') + ' baru atau ganti metode pembayaran.' +
            '<div class="after-actions" style="justify-content:flex-start;margin-top:10px"><button type="button" class="btn btn-primary btn-sm" id="renew">' + icon('autorenew') + (p.method === 'qris' ? 'Buat Kode QR Baru' : 'Buat Kode Baru') + '</button></div></div></div>';
          alertBox.querySelector('#renew').addEventListener('click', renew);
        }
      }
      function startTimer() {
        clearInterval(timer);
        applyState();
        if (!P.isExpired(p)) timer = setInterval(applyState, 500);
      }
      function renew() {
        const r = P.ensureSession({ renew: true });
        if (!r.ok) { UI.toast(r.error === 'method' ? 'Pilih metode pembayaran kembali.' : r.error, 'error', 5000, { carry: true }); FP.app.render(); return; }
        p = r.session;
        expiredShown = false;
        alertBox.innerHTML = '';
        drawCenter();
        startTimer();
        UI.toast(p.method === 'qris' ? 'Kode QR baru dibuat. Berlaku 5 menit.' : 'Kode pembayaran baru dibuat.', 'success');
        confirmBtn.focus();
      }

      /* ---------- Salin kode ---------- */
      card.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-copy]');
        if (!b) return;
        const ok = await U.copyText(b.dataset.copy);
        if (ok) {
          UI.toast(CODE_LABEL[p.method] + ' disalin.', 'success', 2000);
          const label = b.querySelector('span:last-child');
          label.textContent = 'Tersalin';
          setTimeout(() => { if (document.contains(label)) label.textContent = 'Salin'; }, 2000);
        } else {
          UI.toast('Gagal menyalin otomatis. Salin manual: ' + b.dataset.copy, 'warning', 6000);
        }
      });

      /* ---------- Konfirmasi pembayaran simulasi ---------- */
      const lock = (on) => { [changeBtn, cancelBtn].forEach((b) => { b.disabled = on; }); if (on) card.setAttribute('aria-busy', 'true'); else card.removeAttribute('aria-busy'); };
      confirmBtn.addEventListener('click', async () => {
        if (busy || P.isProcessing(co.id)) return;            // anti klik ganda
        if (P.isExpired(p)) { applyState(); UI.toast('Waktu pembayaran telah habis. Buat kode baru untuk melanjutkan.', 'error'); return; }
        busy = true;
        alertBox.innerHTML = '';
        UI.setButtonLoading(confirmBtn, true, 'Memproses pembayaran...');
        lock(true);
        const res = await P.process(co.id);
        busy = false;
        const onPage = document.contains(confirmBtn);
        if (res.ok) {
          if (onPage) FP.app.navigate('#/struk/' + encodeURIComponent(res.tx.id), { view: 'receipt', justPaid: true, id: res.tx.id });
          else UI.toast('Pembayaran ' + res.tx.id + ' berhasil. Struk tersedia di Riwayat.', 'success', 5000);
          return;
        }
        if (!onPage) { UI.toast(res.error, 'error', 5000); return; }
        UI.setButtonLoading(confirmBtn, false);
        lock(false);
        if (res.code === 'expired') { applyState(); UI.toast(res.error, 'error'); }
        else if (res.code === 'invalid') { UI.toast(res.error, 'error', 5000, { carry: true }); FP.app.render(); }
        else {
          alertBox.innerHTML = '<div class="notice err" role="alert" style="margin-bottom:20px">' + icon('error') + '<div><strong>Pembayaran belum tersimpan</strong>' + esc(res.error) + '</div></div>';
          UI.toast(res.error, 'error', 6000);
          applyState();
        }
      });

      changeBtn.addEventListener('click', () => { if (!busy) FP.app.navigate('#/checkout'); });
      cancelBtn.addEventListener('click', async () => {
        if (busy) return;
        const ok = await UI.confirmDialog({ title: 'Batalkan pembayaran?', message: 'Kode pembayaran akan dibatalkan dan Anda kembali ke halaman ' + co.origin.label + '. Tagihan tetap belum lunas.', confirmLabel: 'Ya, Batalkan', cancelLabel: 'Tidak', danger: true, iconName: 'cancel' });
        if (!ok || busy) return;
        FP.checkout.clear();
        UI.toast('Pembayaran dibatalkan.', 'info', 3800, { carry: true });
        FP.app.navigate(co.origin.route);
      });

      drawCenter();
      startTimer();
      return () => clearInterval(timer);
    }
  };

  /* =======================================================================
   * 07 — STRUK / BUKTI PEMBAYARAN
   * ===================================================================== */
  const HERO_TEXT = {
    tagihan: 'Pembayaran tagihan Anda telah berhasil diproses.',
    kuliah: 'Pembayaran biaya kuliah Anda telah berhasil diproses.',
    pulsa: 'Pengisian pulsa/paket data Anda telah berhasil diproses.'
  };

  function successModal(tx) {
    const paidNote = tx.category === 'pulsa' || tx.category === 'data'
      ? 'Produk dikirim ke nomor tujuan (simulasi).'
      : 'Status tagihan telah diperbarui menjadi Lunas.';
    return UI.openModal({
      title: 'Pembayaran Berhasil', icon: 'check_circle', tone: 'success',
      body: '<p class="modal-amount">' + U.rupiah(tx.total) + '</p>' +
        '<dl class="kv compact">' +
          '<div class="kv-row"><dt>ID Transaksi</dt><dd>' + esc(tx.id) + '</dd></div>' +
          '<div class="kv-row"><dt>Layanan</dt><dd>' + esc(tx.title) + '</dd></div>' +
          '<div class="kv-row"><dt>Metode</dt><dd>' + esc(UI.methodLabel(tx)) + '</dd></div>' +
          '<div class="kv-row"><dt>Waktu</dt><dd>' + esc(U.dateTimeShort(tx.createdAt)) + ' WIB</dd></div></dl>' +
        '<p class="small">' + esc(paidNote) + ' Transaksi tersimpan di Riwayat.</p>',
      actions: [
        { label: 'Kembali ke Beranda', variant: 'secondary', value: 'home' },
        { label: 'Lihat Struk', variant: 'primary', value: 'receipt' }
      ]
    }).then((v) => { if (v === 'home') FP.app.navigate('#/beranda'); });
  }

  FP.views.receipt = {
    title: 'Bukti Pembayaran',
    nav: 'riwayat',
    render(main, params) {
      const hand = FP.app.takeHandoff('receipt');
      const id = params[0];
      const tx = id ? S.getTransaction(id) : null;
      if (!tx) {
        main.innerHTML = '<div class="view"><div class="card">' + UI.emptyState({
          iconName: 'receipt_long', title: id ? 'Struk tidak ditemukan' : 'Belum ada struk dipilih',
          text: id ? 'Transaksi ' + id + ' tidak ada di riwayat (mungkin sudah dihapus).' : 'Buka struk dari daftar riwayat transaksi.',
          actionHtml: '<a class="btn btn-primary" href="#/riwayat">Lihat Riwayat</a>'
        }) + '</div></div>';
        return null;
      }
      const justPaid = !!(hand && hand.justPaid && hand.id === tx.id);
      const group = (D.CATEGORIES[tx.category] || {}).group || 'tagihan';
      const codeLabel = tx.method === 'va' ? 'Nomor Virtual Account' : tx.method === 'teller' ? 'Kode Pembayaran' : 'Referensi QRIS';

      main.innerHTML = '<div class="view">' +
        (justPaid ? '<div class="receipt-steps no-print">' + UI.stepper(3) + '</div>' : '') +
        '<div class="receipt-hero no-print">' +
          '<div class="success-ring">' + icon('check_circle') + '</div>' +
          '<h1>Pembayaran Berhasil!</h1>' +
          '<p class="muted">' + esc(HERO_TEXT[group] || HERO_TEXT.tagihan) + '</p>' +
          '<p class="receipt-amount">' + U.rupiah(tx.total) + '</p>' + UI.badge(tx.status, true) +
        '</div>' +
        '<article class="card receipt print-area" aria-labelledby="rc-title">' +
          '<div class="receipt-head"><span class="brand"><span class="brand-mark">' + icon('account_balance_wallet') + '</span><span class="brand-name">FikriPay</span></span>' +
            '<div class="receipt-doc"><strong id="rc-title">Bukti Pembayaran</strong><span>ID Transaksi: ' + esc(tx.id) + '</span></div></div>' +
          '<dl class="kv compact" style="padding:12px 0">' +
            '<div class="kv-row"><dt>Tanggal</dt><dd>' + U.dateLong(tx.createdAt) + '</dd></div>' +
            '<div class="kv-row"><dt>Waktu</dt><dd>' + U.timeWib(tx.createdAt) + '</dd></div>' +
            '<div class="kv-row"><dt>Layanan</dt><dd>' + esc(tx.title) + '</dd></div>' +
            tx.details.map((d) => '<div class="kv-row"><dt>' + esc(d.label) + '</dt><dd>' + esc(d.value) + '</dd></div>').join('') +
            '<div class="kv-row"><dt>Metode Pembayaran</dt><dd>' + esc(UI.methodLabel(tx)) + '</dd></div>' +
            (tx.paymentCode ? '<div class="kv-row"><dt>' + esc(codeLabel) + '</dt><dd class="num">' + esc(P.formatCode(tx.method, tx.paymentCode)) + '</dd></div>' : '') +
            '<div class="kv-row"><dt>Status</dt><dd>' + UI.badge(tx.status) + '</dd></div>' +
          '</dl>' +
          '<hr class="card-sep" style="margin:4px 0 12px">' +
          '<dl class="kv compact">' + tx.items.map((i) => '<div class="kv-row"><dt>' + esc(i.label) + '</dt><dd>' + U.rupiah(i.amount) + '</dd></div>').join('') +
            '<div class="kv-row"><dt>Biaya Admin</dt><dd>' + U.rupiah(tx.admin) + '</dd></div></dl>' +
          '<hr class="dashed-sep">' +
          '<div class="total-row" style="border:0;margin:0;padding-top:8px"><span class="k">Total Pembayaran</span><span class="v">' + U.rupiah(tx.total) + '</span></div>' +
          '<p class="faint xsmall" style="margin-top:12px">Bukti transaksi ini merupakan simulasi untuk keperluan akademik. Bukan bukti pembayaran sah.</p>' +
          '<div class="receipt-actions no-print">' +
            '<button class="btn btn-soft" type="button" id="pdf-btn">' + icon('picture_as_pdf') + 'Unduh PDF</button>' +
            '<button class="btn btn-soft" type="button" id="print-btn">' + icon('print') + 'Cetak Struk</button>' +
          '</div>' +
        '</article>' +
        '<div class="after-actions no-print"><a class="btn btn-primary" href="#/beranda">Kembali ke Beranda</a><a class="btn btn-secondary" href="#/riwayat">Lihat Riwayat</a></div>' +
        '<p class="muted small no-print" style="text-align:center">Bukti transaksi ini merupakan simulasi untuk keperluan akademik.</p>' +
      '</div>';

      main.querySelector('#print-btn').addEventListener('click', () => window.print());

      const pdfBtn = main.querySelector('#pdf-btn');
      pdfBtn.addEventListener('click', async () => {
        if (pdfBtn.disabled) return;
        UI.setButtonLoading(pdfBtn, true, 'Menyiapkan PDF...');
        const r = await FP.pdf.download(tx);
        if (!document.contains(pdfBtn)) return;
        UI.setButtonLoading(pdfBtn, false);
        if (r.ok) { UI.toast('Struk PDF diunduh: Struk-FikriPay-' + tx.id + '.pdf', 'success'); return; }
        const print = await UI.openModal({
          title: 'PDF tidak dapat dibuat', icon: 'picture_as_pdf', tone: 'warning',
          body: '<p>Pustaka jsPDF gagal dimuat (CDN dan salinan lokal). Anda tetap dapat menyimpan struk sebagai PDF: klik <strong>Cetak / Simpan PDF</strong>, lalu pilih tujuan printer <strong>Simpan sebagai PDF</strong>.</p>',
          actions: [{ label: 'Tutup', variant: 'secondary', value: false }, { label: 'Cetak / Simpan PDF', variant: 'primary', value: true }]
        });
        if (print) window.print();
      });

      // Modal sukses setelah router selesai memindahkan fokus ke konten utama
      let t = null;
      if (justPaid) t = setTimeout(() => successModal(tx), 60);
      return () => clearTimeout(t);
    }
  };
})();
