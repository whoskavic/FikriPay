/* =========================================================================
 * FikriPay — views/home.js  (referensi 01-homepage)
 * Saldo simulasi + toggle, promo carousel, 8 layanan, Pembayaran Cepat
 * (tab benar-benar mengubah form & meneruskan input), transaksi terakhir,
 * dan grafik pengeluaran bulanan dari transaksi tersimpan.
 * ========================================================================= */
FP.views = FP.views || {};

FP.views.home = (function () {
  'use strict';
  const D = FP.data, U = FP.utils, UI = FP.ui, S = FP.storage;
  const esc = U.escapeHtml, icon = UI.icon;

  const SERVICES = [
    { label: 'Listrik PLN',  cat: 'pln',      href: '#/tagihan/pln' },
    { label: 'Air PDAM',     cat: 'pdam',     href: '#/tagihan/pdam' },
    { label: 'Internet',     cat: 'internet', href: '#/tagihan/internet' },
    { label: 'Seminar',      cat: 'seminar',  href: '#/tagihan/seminar' },
    { label: 'Biaya Kuliah', cat: 'spp',      href: '#/kuliah' },
    { label: 'Pulsa',        cat: 'pulsa',    href: '#/pulsa' },
    { label: 'Paket Data',   cat: 'data',     href: '#/pulsa/data' },
    { label: 'Riwayat',      cat: null,       href: '#/riwayat', icon: 'receipt_long' }
  ];

  /** Konfigurasi tab Pembayaran Cepat. */
  const QUICK = {
    pulsa:    { label: 'Pulsa',        f1: 'Nomor Handphone', ph: 'Contoh: 081234567890', ico: 'smartphone', f2: 'Nominal Pulsa', btn: 'Beli Sekarang', hint: 'Operator akan terdeteksi secara otomatis.' },
    data:     { label: 'Paket Data',   f1: 'Nomor Handphone', ph: 'Contoh: 081234567890', ico: 'smartphone', f2: 'Pilih Paket Data', btn: 'Beli Sekarang', hint: 'Daftar paket menyesuaikan operator yang terdeteksi.' },
    pln:      { label: 'Listrik PLN',  f1: 'ID Pelanggan PLN', ph: 'Contoh: 123456789012', ico: 'bolt', f2: null, btn: 'Cek Tagihan', hint: '8–12 digit angka. Tagihan akan langsung dicek di halaman Bayar Tagihan.' },
    pdam:     { label: 'Air PDAM',     f1: 'Nomor Pelanggan PDAM', ph: 'Contoh: 11223344', ico: 'water_drop', f2: null, btn: 'Cek Tagihan', hint: '8–12 digit angka.' },
    internet: { label: 'Internet',     f1: 'ID Pelanggan Internet', ph: 'Contoh: 1122334455', ico: 'router', f2: null, btn: 'Cek Tagihan', hint: '8–12 digit angka.' },
    kuliah:   { label: 'Biaya Kuliah', f1: 'NIM atau Kode Tagihan', ph: 'Contoh: 231011401029', ico: 'school', f2: null, btn: 'Lihat Tagihan', hint: 'NIM 12 digit, atau kode tagihan 15 digit.' }
  };

  let promoTimer = null;

  function render(main) {
    const tx = S.getTransactions();
    const hidden = S.isBalanceHidden();
    const nowKey = U.monthKey(new Date());

    main.innerHTML = '<div class="view">' +
      /* 1. Saldo & Promo */
      '<section class="home-top" aria-label="Ringkasan saldo dan promo">' +
        '<div class="wallet">' +
          '<div>' +
            '<div class="wallet-top"><div><p class="wallet-greet">Selamat datang, Fikri!</p><h2 class="wallet-title">Saldo FikriPay</h2></div>' +
            '<span class="wallet-ico">' + icon('account_balance_wallet') + '</span></div>' +
            '<div class="wallet-balance"><span class="wallet-amount" id="balance" aria-live="polite">' + balanceText(hidden) + '</span>' +
            '<button class="wallet-eye" id="toggle-balance" type="button" aria-pressed="' + hidden + '" aria-label="' + (hidden ? 'Tampilkan saldo' : 'Sembunyikan saldo') + '">' +
            '<span class="ms" aria-hidden="true" data-fb="👁">' + (hidden ? 'visibility_off' : 'visibility') + '</span></button></div>' +
          '</div>' +
          '<div class="wallet-foot"><span title="Saldo hanya informasi, bukan metode pembayaran">Saldo Simulasi • hanya informasi</span>' +
          '<span class="wallet-chip">' + icon('verified_user') + 'Aktif</span></div>' +
        '</div>' +
        '<div class="promo" role="region" aria-roledescription="carousel" aria-label="Promo FikriPay">' +
          '<div class="promo-slide" id="promo-slide" aria-live="polite"></div>' +
          '<div class="promo-controls">' +
            '<div class="promo-dots" role="group" aria-label="Pilih slide">' + D.PROMOS.map((p, i) =>
              '<button type="button" class="promo-dot" data-i="' + i + '" aria-label="Slide ' + (i + 1) + ': ' + esc(p.title) + '"></button>').join('') + '</div>' +
            '<div class="promo-arrows">' +
              '<button type="button" class="promo-arrow" id="promo-prev" aria-label="Slide sebelumnya"><span class="ms" aria-hidden="true" data-fb="‹">chevron_left</span></button>' +
              '<button type="button" class="promo-arrow" id="promo-next" aria-label="Slide berikutnya"><span class="ms" aria-hidden="true" data-fb="›">chevron_right</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +

      /* 2. Layanan */
      '<section aria-labelledby="svc-title" style="display:grid;gap:16px">' +
        '<h2 class="section-title" id="svc-title">Layanan FikriPay</h2>' +
        '<div class="card"><div class="services">' + SERVICES.map((s) =>
          '<a class="service" href="' + s.href + '">' +
          (s.cat ? UI.catIcon(s.cat) : '<span class="cat-icon tone-neutral">' + icon(s.icon) + '</span>') +
          '<span>' + esc(s.label) + '</span></a>').join('') + '</div></div>' +
      '</section>' +

      /* 3. Pembayaran Cepat */
      '<section class="card" aria-labelledby="quick-title">' +
        '<h2 class="section-title" id="quick-title" style="margin-bottom:16px">Pembayaran Cepat</h2>' +
        '<div class="tabs" role="tablist" aria-label="Jenis pembayaran cepat">' + Object.keys(QUICK).map((k, i) =>
          '<button type="button" class="tab" role="tab" id="qt-' + k + '" data-tab="' + k + '" aria-selected="' + (i === 0) + '" aria-controls="quick-panel" tabindex="' + (i === 0 ? 0 : -1) + '">' + esc(QUICK[k].label) + '</button>').join('') + '</div>' +
        '<form id="quick-panel" role="tabpanel" aria-labelledby="qt-pulsa" novalidate>' +
          '<div class="quick-form" id="quick-form"></div>' +
        '</form>' +
      '</section>' +

      /* 4. Transaksi terakhir & pengeluaran */
      '<section class="home-bottom">' +
        '<div class="card">' +
          '<div class="card-head"><h2 class="section-title">Transaksi Terakhir</h2><a href="#/riwayat" class="link-btn">Lihat Semua</a></div>' +
          recentList(tx) +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><h2 class="section-title">Pengeluaran Bulanan</h2>' +
            '<div class="select-wrap sm"><label class="sr-only" for="spend-month">Pilih bulan</label>' +
            '<select class="select select-sm" id="spend-month">' + monthOptions(nowKey) + '</select></div></div>' +
          '<div id="spend-box"></div>' +
        '</div>' +
      '</section>' +
    '</div>';

    bindBalance(main);
    const stopPromo = bindPromo(main);
    bindQuick(main);
    const monthSel = main.querySelector('#spend-month');
    const drawSpend = () => renderSpend(main, tx, monthSel.value);
    monthSel.addEventListener('change', drawSpend);
    drawSpend();

    return stopPromo;
  }

  const balanceText = (hidden) => (hidden ? 'Rp•••••••' : U.rupiah(D.SIM_BALANCE));

  function bindBalance(main) {
    const btn = main.querySelector('#toggle-balance');
    btn.addEventListener('click', () => {
      const hidden = !S.isBalanceHidden();
      S.setBalanceHidden(hidden);
      main.querySelector('#balance').textContent = balanceText(hidden);
      btn.setAttribute('aria-pressed', String(hidden));
      btn.setAttribute('aria-label', hidden ? 'Tampilkan saldo' : 'Sembunyikan saldo');
      btn.querySelector('.ms').textContent = hidden ? 'visibility_off' : 'visibility';
    });
  }

  /* ---------------- Carousel ---------------- */
  function bindPromo(main) {
    let idx = 0;
    const slideEl = main.querySelector('#promo-slide');
    const dots = main.querySelectorAll('.promo-dot');
    const show = (i) => {
      idx = (i + D.PROMOS.length) % D.PROMOS.length;
      const p = D.PROMOS[idx];
      slideEl.innerHTML = '<div class="promo-text promo-fade">' +
        '<span class="promo-badge">' + esc(p.badge) + '</span>' +
        '<h1 class="promo-title">' + esc(p.title) + '</h1>' +
        '<p class="promo-desc">' + esc(p.desc) + '</p>' +
        '<a class="btn btn-primary" href="' + esc(p.href) + '">' + esc(p.cta) + icon('arrow_forward') + '</a></div>' +
        '<div class="promo-art promo-fade"><img src="' + esc(p.img) + '" alt="' + esc(p.alt) + '" width="220" height="168"></div>';
      dots.forEach((d, j) => d.setAttribute('aria-current', String(j === idx)));
    };
    const restart = () => { clearInterval(promoTimer); promoTimer = setInterval(() => show(idx + 1), 6000); };
    main.querySelector('#promo-prev').addEventListener('click', () => { show(idx - 1); restart(); });
    main.querySelector('#promo-next').addEventListener('click', () => { show(idx + 1); restart(); });
    dots.forEach((d) => d.addEventListener('click', () => { show(Number(d.dataset.i)); restart(); }));
    const promo = main.querySelector('.promo');
    promo.addEventListener('mouseenter', () => clearInterval(promoTimer));
    promo.addEventListener('mouseleave', restart);
    promo.addEventListener('focusin', () => clearInterval(promoTimer));
    show(0); restart();
    return () => clearInterval(promoTimer);
  }

  /* ---------------- Pembayaran Cepat ---------------- */
  function bindQuick(main) {
    const tabs = main.querySelectorAll('.tab[data-tab]');
    const formWrap = main.querySelector('#quick-form');
    const form = main.querySelector('#quick-panel');
    let active = 'pulsa';

    const select = (key, focus) => {
      active = key;
      tabs.forEach((t) => {
        const on = t.dataset.tab === key;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus();
      });
      form.setAttribute('aria-labelledby', 'qt-' + key);
      drawQuickForm(formWrap, key);
    };
    tabs.forEach((t) => t.addEventListener('click', () => select(t.dataset.tab)));
    main.querySelector('[role="tablist"]').addEventListener('keydown', (e) => {
      const keys = Object.keys(QUICK);
      const i = keys.indexOf(active);
      if (e.key === 'ArrowRight') { e.preventDefault(); select(keys[(i + 1) % keys.length], true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); select(keys[(i - 1 + keys.length) % keys.length], true); }
    });
    form.addEventListener('submit', (e) => { e.preventDefault(); submitQuick(formWrap, active); });
    select('pulsa');
  }

  function drawQuickForm(wrap, key) {
    const c = QUICK[key];
    const isPhone = key === 'pulsa' || key === 'data';
    let f2 = '';
    if (key === 'pulsa') {
      f2 = '<div class="field"><label for="q2">' + c.f2 + '</label><div class="select-wrap"><select class="select" id="q2" aria-describedby="q2-msg">' +
        '<option value="">Pilih nominal</option>' + D.PULSA_NOMINALS.map((n) => '<option value="' + n + '">' + U.rupiah(n) + '</option>').join('') +
        '</select></div><p class="field-msg" id="q2-msg"></p></div>';
    } else if (key === 'data') {
      f2 = '<div class="field"><label for="q2">' + c.f2 + '</label><div class="select-wrap"><select class="select" id="q2" disabled aria-describedby="q2-msg">' +
        '<option value="">Masukkan nomor terlebih dahulu</option></select></div><p class="field-msg" id="q2-msg"></p></div>';
    } else {
      f2 = '<div class="field"><span class="label" aria-hidden="true">&nbsp;</span><div class="notice" style="min-height:48px;align-items:center;padding:10px 14px">' +
        icon('info') + '<span>' + esc(c.hint) + '</span></div></div>';
    }
    wrap.innerHTML =
      '<div class="field"><label for="q1">' + esc(c.f1) + '</label><div class="input-wrap">' + icon(c.ico) +
      '<input class="input" id="q1" name="q1" type="text" inputmode="numeric" autocomplete="off" placeholder="' + esc(c.ph) + '" aria-describedby="q1-msg" maxlength="' + (key === 'kuliah' ? 15 : isPhone ? 13 : 12) + '"></div>' +
      '<p class="field-msg" id="q1-msg">' + (isPhone ? esc(c.hint) : '') + '</p></div>' +
      f2 +
      '<button class="btn btn-primary" type="submit">' + esc(c.btn) + '</button>';

    const q1 = wrap.querySelector('#q1');
    const msg = wrap.querySelector('#q1-msg');
    q1.addEventListener('input', () => {
      q1.value = U.digitsOnly(q1.value);
      if (isPhone) phoneFeedback(wrap, key);
      else UI.setFieldState(q1, msg, '', null);
    });
  }

  /** Validasi nomor HP real-time + isi daftar paket bila tab Paket Data. */
  function phoneFeedback(wrap, key) {
    const q1 = wrap.querySelector('#q1'), msg = wrap.querySelector('#q1-msg');
    const v = q1.value;
    const prov = U.detectProvider(v);
    const res = U.validatePhone(v);
    if (!v) UI.setFieldState(q1, msg, QUICK[key].hint, null);
    else if (v.length >= 2 && !v.startsWith('08')) UI.setFieldState(q1, msg, 'Nomor handphone harus diawali 08.', 'error');
    else if (v.length >= 4 && !prov) UI.setFieldState(q1, msg, 'Prefix ' + v.slice(0, 4) + ' tidak dikenali operator mana pun.', 'error');
    else if (prov && res.ok) UI.setFieldState(q1, msg, 'Nomor ' + prov.name + ' terdeteksi.', 'success');
    else if (prov) UI.setFieldState(q1, msg, 'Operator ' + prov.name + ' • ' + v.length + '/10–13 digit', null);
    else UI.setFieldState(q1, msg, QUICK[key].hint, null);

    if (key === 'data') {
      const sel = wrap.querySelector('#q2');
      const pk = prov ? D.DATA_PACKAGES[prov.key] : null;
      const prevProv = sel.dataset.prov || '';
      if ((prov && prov.key) === prevProv) return;
      sel.dataset.prov = prov ? prov.key : '';
      sel.disabled = !pk;
      sel.innerHTML = pk
        ? '<option value="">Pilih paket ' + esc(prov.name) + '</option>' + pk.map((p) => '<option value="' + p.id + '">' + esc(p.name) + ' — ' + U.rupiah(p.price) + '</option>').join('')
        : '<option value="">Masukkan nomor terlebih dahulu</option>';
    }
  }

  function submitQuick(wrap, key) {
    const q1 = wrap.querySelector('#q1'), msg = wrap.querySelector('#q1-msg');
    const q2 = wrap.querySelector('#q2'), msg2 = wrap.querySelector('#q2-msg');
    const v = q1.value.trim();

    if (key === 'pulsa' || key === 'data') {
      const res = U.validatePhone(v);
      const prov = U.detectProvider(v);
      let bad = false;
      if (!res.ok) { UI.setFieldState(q1, msg, res.error, 'error'); bad = true; }
      else if (!prov) { UI.setFieldState(q1, msg, 'Prefix nomor tidak dikenali operator mana pun.', 'error'); bad = true; }
      if (!q2.value) { UI.setFieldState(q2, msg2, key === 'pulsa' ? 'Pilih nominal pulsa.' : 'Pilih paket data.', 'error'); bad = true; }
      else UI.setFieldState(q2, msg2, '', null);
      if (bad) { (wrap.querySelector('[aria-invalid="true"]') || q1).focus(); return; }
      FP.app.navigate(key === 'pulsa' ? '#/pulsa' : '#/pulsa/data', {
        view: 'topup', phone: res.value, mode: key, nominal: key === 'pulsa' ? Number(q2.value) : null, packageId: key === 'data' ? q2.value : null
      });
      return;
    }

    if (key === 'kuliah') {
      if (/^\d{12}$/.test(v)) return FP.app.navigate('#/kuliah', { view: 'tuition', mode: 'nim', value: v, auto: true });
      if (/^\d{15}$/.test(v)) return FP.app.navigate('#/kuliah/kode', { view: 'tuition', mode: 'kode', value: v, auto: true });
      UI.setFieldState(q1, msg, v ? 'Masukkan NIM 12 digit atau kode tagihan 15 digit (saat ini ' + v.length + ' digit).' : 'NIM atau kode tagihan wajib diisi.', 'error');
      q1.focus();
      return;
    }

    // Tagihan PLN/PDAM/Internet
    if (!/^\d{8,12}$/.test(v)) {
      UI.setFieldState(q1, msg, v ? 'Nomor harus 8–12 digit angka (saat ini ' + v.length + ' digit).' : QUICK[key].f1 + ' wajib diisi.', 'error');
      q1.focus();
      return;
    }
    FP.app.navigate('#/tagihan/' + key, { view: 'bills', category: key, id: v, auto: true });
  }

  /* ---------------- Transaksi & grafik ---------------- */
  function recentList(tx) {
    if (!tx.length) {
      return UI.emptyState({ iconName: 'receipt_long', title: 'Belum ada transaksi', text: 'Transaksi yang berhasil akan tampil di sini.',
        actionHtml: '<a class="btn btn-soft" href="#/tagihan">Mulai Bayar Tagihan</a>' });
    }
    return '<div class="tx-list">' + tx.slice(0, 5).map((t) =>
      '<a class="tx-row" href="#/struk/' + encodeURIComponent(t.id) + '" aria-label="Lihat struk ' + esc(t.title) + ' ' + U.rupiah(t.total) + '">' +
        '<div class="tx-main">' + UI.catIcon(t.category) + '<div style="min-width:0"><p class="tx-title">' + esc(t.title) + '</p>' +
        '<p class="tx-meta">' + U.dateShort(t.createdAt) + ' • ' + esc(UI.methodLabel(t)) + '</p></div></div>' +
        '<div class="tx-side"><span class="tx-amount">' + U.rupiah(t.total) + '</span>' + UI.badge(t.status) + '</div>' +
      '</a>').join('') + '</div>';
  }

  function monthOptions(nowKey) {
    let html = '';
    for (let i = 0; i < 12; i++) {
      const k = U.shiftMonth(nowKey, -i);
      html += '<option value="' + k + '">' + U.monthLabel(k) + '</option>';
    }
    return html;
  }

  function renderSpend(main, tx, key) {
    const series = UI.monthlySpending(tx, key, 6);
    const cur = series[series.length - 1];
    const count = tx.filter((t) => t.status === 'success' && U.monthKey(t.createdAt) === key).length;
    main.querySelector('#spend-box').innerHTML =
      '<p class="muted small">Total pengeluaran ' + esc(U.monthLabel(key, true)) + '</p>' +
      '<p class="spend-total">' + U.rupiah(cur.total) + '</p>' +
      '<p class="muted small" style="margin-bottom:20px">' + count + ' transaksi berhasil</p>' +
      UI.barChart(series);
  }

  return { nav: 'beranda', title: 'Beranda', render };
})();
