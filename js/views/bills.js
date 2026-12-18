/* =========================================================================
 * FikriPay — views/bills.js  (referensi 02-bills)
 * Bayar Tagihan: PLN pascabayar, PDAM, Internet, Seminar/Event.
 * Validasi real-time & submit, loading 800–1500 ms, hasil hanya bila valid
 * dan ditemukan, hasil lama dihapus saat kategori/input berubah,
 * tagihan lunas tidak dapat dibayar ulang.
 * ========================================================================= */
FP.views = FP.views || {};

FP.views.bills = (function () {
  'use strict';
  const D = FP.data, U = FP.utils, UI = FP.ui, S = FP.storage;
  const esc = U.escapeHtml, icon = UI.icon;
  const ORDER = ['pln', 'pdam', 'internet', 'seminar'];

  function render(main, params) {
    const hand = FP.app.takeHandoff('bills');
    const state = {
      cat: ORDER.includes(params[0]) ? params[0] : 'pln',
      result: null,      // { id, bill, paid }
      req: 0             // token permintaan; naik setiap input berubah agar respons lama diabaikan
    };
    if (hand && ORDER.includes(hand.category)) state.cat = hand.category;

    main.innerHTML = '<div class="view">' +
      UI.pageHead({ crumbs: [{ label: 'Beranda', href: '#/beranda' }, { label: 'Bayar Tagihan' }], title: 'Bayar Tagihan', desc: 'Cek dan bayar berbagai tagihan Anda dengan mudah dan aman.' }) +
      '<div class="choice-grid cols-4" role="radiogroup" aria-label="Kategori tagihan" id="cat-group">' + ORDER.map((k) => {
        const c = D.BILL_CATEGORIES[k];
        return '<button type="button" class="choice cat-card" role="radio" data-cat="' + k + '" aria-checked="false">' +
          '<span class="cat-icon tone-' + c.tone + '">' + icon(c.icon) + '</span>' +
          '<span><span class="choice-title" style="display:block">' + esc(c.label) + '</span><span class="choice-sub" style="display:block">' + esc(c.desc) + '</span></span>' +
          '<span class="check-mark">' + icon('check') + '</span></button>';
      }).join('') + '</div>' +

      '<div class="layout-2 wide-aside">' +
        '<section class="card" aria-labelledby="cust-title">' +
          '<div class="card-head" style="padding-bottom:16px;border-bottom:1px solid var(--border);margin-bottom:20px">' +
            '<h2 class="card-title" id="cust-title">Informasi Pelanggan</h2><span class="pill" id="cat-pill"></span></div>' +
          '<form id="bill-form" novalidate>' +
            '<div class="field-row">' +
              '<div class="field"><label for="bill-id" id="bill-label"></label>' +
                '<div class="input-wrap"><span class="ms" aria-hidden="true" id="bill-ico">tag</span>' +
                '<input class="input" id="bill-id" type="text" autocomplete="off" aria-describedby="bill-msg"></div>' +
                '<p class="field-msg" id="bill-msg" aria-live="polite"></p></div>' +
              '<button class="btn btn-primary" type="submit" id="check-btn" style="margin-top:25px;height:48px">Cek Tagihan</button>' +
            '</div>' +
          '</form>' +
          '<hr class="card-sep">' +
          '<div id="bill-result" aria-live="polite"></div>' +
        '</section>' +

        '<aside class="card sticky-aside" aria-labelledby="sum-title">' +
          '<h2 class="card-title" id="sum-title" style="padding-bottom:16px;border-bottom:1px solid var(--border);margin-bottom:8px">Rincian Pembayaran</h2>' +
          '<div id="bill-summary"></div>' +
        '</aside>' +
      '</div>' +

      '<section class="info-box" aria-labelledby="info-title"><span class="info-ico">' + icon('info') + '</span><div>' +
        '<h3 id="info-title">Informasi Pembayaran</h3><ul>' +
        '<li>Pastikan ID pelanggan yang dimasukkan sudah benar.</li>' +
        '<li>Tagihan yang sudah lunas tidak dapat dibayar kembali.</li>' +
        '<li>Bukti pembayaran dapat diunduh setelah transaksi berhasil.</li>' +
        '<li>Seluruh data pelanggan adalah data dummy untuk simulasi akademik.</li></ul></div></section>' +
    '</div>';

    const input = main.querySelector('#bill-id');
    const msg = main.querySelector('#bill-msg');
    const btn = main.querySelector('#check-btn');

    /* ----- Kategori ----- */
    function setCategory(cat, focusCard) {
      state.cat = cat;
      const c = D.BILL_CATEGORIES[cat];
      main.querySelectorAll('[data-cat]').forEach((b) => {
        const on = b.dataset.cat === cat;
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on ? 0 : -1;
        if (on && focusCard) b.focus();
      });
      main.querySelector('#cat-pill').innerHTML = icon(D.CATEGORIES[cat].icon) + esc(c.label);
      main.querySelector('#bill-label').textContent = c.idLabel;
      main.querySelector('#bill-ico').textContent = c.inputIcon;
      input.placeholder = c.placeholder;
      input.inputMode = c.mode === 'numeric' ? 'numeric' : 'text';
      input.maxLength = 16;
      input.value = '';
      UI.setFieldState(input, msg, c.hint, null);
      resetResult();
      if (location.hash !== '#/tagihan/' + cat) history.replaceState(null, '', '#/tagihan/' + cat);
    }

    main.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => setCategory(b.dataset.cat)));
    main.querySelector('#cat-group').addEventListener('keydown', (e) => {
      const i = ORDER.indexOf(state.cat);
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); setCategory(ORDER[(i + 1) % 4], true); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); setCategory(ORDER[(i + 3) % 4], true); }
    });

    /* ----- Validasi ----- */
    function validate(value, onSubmit) {
      const c = D.BILL_CATEGORIES[state.cat];
      const v = value.trim();
      if (!v) return { ok: false, msg: onSubmit ? c.idLabel + ' wajib diisi.' : c.hint, level: onSubmit ? 'error' : null };
      if (c.mode === 'numeric' && /\D/.test(v)) return { ok: false, msg: 'Hanya boleh berisi angka (0–9).', level: 'error' };
      if (c.mode === 'alnum' && /[^A-Z0-9]/.test(v)) return { ok: false, msg: 'Hanya boleh huruf dan angka tanpa spasi/simbol.', level: 'error' };
      if (v.length > 12) return { ok: false, msg: 'Maksimal 12 karakter (saat ini ' + v.length + ').', level: 'error' };
      if (v.length < 8) return { ok: false, msg: onSubmit ? 'Minimal 8 karakter (saat ini ' + v.length + ').' : v.length + '/8–12 karakter', level: onSubmit ? 'error' : null };
      return { ok: true, msg: 'Format valid. Klik "Cek Tagihan".', level: 'success' };
    }

    input.addEventListener('input', () => {
      if (D.BILL_CATEGORIES[state.cat].mode === 'alnum') {
        const pos = input.selectionStart;
        input.value = input.value.toUpperCase();
        try { input.setSelectionRange(pos, pos); } catch (e) { /* abaikan */ }
      }
      const r = validate(input.value, false);
      UI.setFieldState(input, msg, r.msg, r.level);
      resetResult();
    });

    main.querySelector('#bill-form').addEventListener('submit', (e) => { e.preventDefault(); check(); });

    /* ----- Cek tagihan (simulasi API) ----- */
    async function check() {
      const r = validate(input.value, true);
      UI.setFieldState(input, msg, r.msg, r.level);
      if (!r.ok) { input.focus(); UI.toast(r.msg, 'error'); return; }
      const id = input.value.trim();
      const cat = state.cat;
      const token = ++state.req;
      state.result = null;
      drawLoading();
      UI.setButtonLoading(btn, true, 'Mengecek...');
      await U.fakeLatency();
      if (token !== state.req || cat !== state.cat || !document.contains(btn)) return; // input berubah: abaikan respons lama
      UI.setButtonLoading(btn, false);
      const bill = D.BILLS[cat][id];
      if (!bill) {
        drawNotFound(id);
        drawSummary();
        UI.toast(D.BILL_CATEGORIES[cat].idLabel + ' ' + id + ' tidak terdaftar.', 'error');
        return;
      }
      state.result = { id, bill, paid: S.isBillPaid(cat, id) };
      drawResult();
      drawSummary();
      UI.toast(state.result.paid ? 'Tagihan ditemukan — status sudah lunas.' : 'Tagihan ditemukan.', state.result.paid ? 'info' : 'success');
    }

    function resetResult() {
      state.req++;
      state.result = null;
      UI.setButtonLoading(btn, false);
      main.querySelector('#bill-result').innerHTML = '<div class="placeholder">' + icon('manage_search') +
        '<p>Masukkan ' + esc(D.BILL_CATEGORIES[state.cat].idLabel.toLowerCase()) + ' lalu klik <strong>Cek Tagihan</strong> untuk melihat detail.</p></div>';
      drawSummary();
    }

    function drawLoading() {
      main.querySelector('#bill-result').innerHTML =
        '<div class="result-loading" role="status">' + '<span class="spinner spinner-lg" aria-hidden="true"></span><span>Mengecek tagihan ke server simulasi...</span></div>' +
        '<div class="skeleton-list" aria-hidden="true"><div class="skeleton" style="width:60%"></div><div class="skeleton"></div><div class="skeleton" style="width:80%"></div><div class="skeleton" style="width:45%"></div></div>';
      main.querySelector('#bill-summary').innerHTML = '<div class="skeleton-list" aria-hidden="true"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton" style="width:70%"></div></div>';
    }

    function drawNotFound(id) {
      main.querySelector('#bill-result').innerHTML = '<div class="notice err" role="alert">' + icon('error') + '<div><strong>Data tidak ditemukan</strong>' +
        esc(D.BILL_CATEGORIES[state.cat].idLabel) + ' <b>' + esc(id) + '</b> tidak terdaftar. Periksa kembali nomor Anda atau lihat data uji di halaman Bantuan.</div></div>';
    }

    function drawResult() {
      const { id, bill, paid } = state.result;
      const c = D.BILL_CATEGORIES[state.cat];
      const seminar = state.cat === 'seminar';
      const rows = [
        [seminar ? 'Nama Peserta' : 'Nama Pelanggan', esc(bill.name)],
        [seminar ? 'Kode Registrasi' : 'ID Pelanggan', esc(id)],
        [seminar ? 'Lokasi' : 'Alamat', esc(bill.address)],
        [c.extraLabel, esc(bill.extra)],
        [seminar ? 'Tanggal Acara' : 'Periode Tagihan', esc(bill.period)],
        ['Jatuh Tempo', esc(U.isoDateLong(bill.dueDate))],
        ['Status', UI.badge(paid ? 'paid' : 'unpaid')]
      ];
      main.querySelector('#bill-result').innerHTML = '<h3 class="section-title" style="font-size:16px;margin-bottom:8px">Detail ' + (seminar ? 'Peserta' : 'Pelanggan') + '</h3>' +
        '<dl class="kv">' + rows.map((r) => '<div class="kv-row"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>').join('') + '</dl>';
    }

    function drawSummary() {
      const box = main.querySelector('#bill-summary');
      const res = state.result;
      if (!res) {
        box.innerHTML = '<div class="placeholder">' + icon('receipt_long') + '<p>Rincian pembayaran akan muncul setelah tagihan ditemukan.</p></div>' +
          '<button class="btn btn-primary btn-block" type="button" disabled>Lanjutkan Pembayaran ' + icon('arrow_forward') + '</button>' +
          '<p class="sim-note">' + icon('verified_user') + 'Transaksi ini merupakan simulasi pembayaran.</p>';
        return;
      }
      const c = D.BILL_CATEGORIES[state.cat];
      const items = [{ label: c.amountLabel, amount: res.bill.amount }];
      if (res.bill.penalty > 0) items.push({ label: 'Denda', amount: res.bill.penalty });
      const t = U.sumTotal(items, D.ADMIN_FEE.bill);
      box.innerHTML = '<dl class="kv compact">' + items.map((i) => '<div class="kv-row"><dt>' + esc(i.label) + '</dt><dd>' + U.rupiah(i.amount) + '</dd></div>').join('') +
          (res.bill.penalty > 0 ? '' : '<div class="kv-row"><dt>Denda</dt><dd>' + U.rupiah(0) + '</dd></div>') +
          '<div class="kv-row"><dt>Biaya Admin</dt><dd>' + U.rupiah(t.admin) + '</dd></div></dl>' +
        '<div class="total-row" style="margin-bottom:20px"><span class="k">Total Pembayaran</span><span class="v">' + U.rupiah(t.total) + '</span></div>' +
        (res.paid
          ? '<div class="notice ok" style="margin-bottom:12px">' + icon('task_alt') + '<div><strong>Tagihan sudah lunas</strong>Tagihan ini tidak dapat dibayar lagi.</div></div>' +
            '<button class="btn btn-primary btn-block" type="button" disabled>Tagihan Sudah Lunas</button>'
          : '<button class="btn btn-primary btn-block" type="button" id="to-checkout">Lanjutkan Pembayaran ' + icon('arrow_forward') + '</button>') +
        '<p class="sim-note">' + icon('verified_user') + 'Transaksi ini merupakan simulasi pembayaran.</p>';
      const go = box.querySelector('#to-checkout');
      if (go) go.addEventListener('click', () => {
        const out = FP.checkout.create({ type: 'bill', category: state.cat, id: res.id });
        if (!out.ok) { UI.toast(out.error, 'error'); return; }
        FP.app.navigate('#/checkout');
      });
    }

    setCategory(state.cat);
    if (hand && hand.id) {
      input.value = hand.id;
      const r = validate(hand.id, false);
      UI.setFieldState(input, msg, r.msg, r.level);
      if (hand.auto) check();
    }

    return () => { state.req++; };
  }

  return { nav: 'tagihan', title: 'Bayar Tagihan', render };
})();
