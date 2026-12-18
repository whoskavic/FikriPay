/* =========================================================================
 * FikriPay — views/tuition.js  (referensi 03-tuition)
 * Biaya Kuliah / SPP: cari berdasarkan NIM (12 digit) → daftar 8 cicilan,
 * pilih beberapa cicilan (admin sekali), select-all hanya cicilan belum lunas,
 * progress & ringkasan dinamis. Tab Kode Tagihan (15 digit) untuk tagihan
 * spesifik seperti UTS.
 * ========================================================================= */
FP.views = FP.views || {};

FP.views.tuition = (function () {
  'use strict';
  const D = FP.data, U = FP.utils, UI = FP.ui, S = FP.storage;
  const esc = U.escapeHtml, icon = UI.icon;

  function render(main, params) {
    const hand = FP.app.takeHandoff('tuition');
    const state = {
      mode: params[0] === 'kode' ? 'kode' : 'nim',
      nim: null,          // NIM yang sedang ditampilkan
      selected: new Set(),
      code: null,         // kode tagihan yang sedang ditampilkan
      req: 0
    };
    if (hand && (hand.mode === 'kode' || hand.mode === 'nim')) state.mode = hand.mode;

    main.innerHTML = '<div class="view">' +
      UI.pageHead({ crumbs: [{ label: 'Beranda', href: '#/beranda' }, { label: 'Biaya Kuliah' }], title: 'Biaya Kuliah', desc: 'Kelola dan bayar tagihan perkuliahan Anda dengan mudah.' }) +
      '<section class="card" aria-labelledby="search-title">' +
        '<h2 class="card-title" id="search-title" style="margin-bottom:16px">Cari Tagihan Kuliah</h2>' +
        '<div class="tabs" role="tablist" aria-label="Metode pencarian">' +
          '<button type="button" class="tab" role="tab" id="tab-nim" data-mode="nim" aria-controls="panel-search">' + icon('badge') + 'Berdasarkan NIM</button>' +
          '<button type="button" class="tab" role="tab" id="tab-kode" data-mode="kode" aria-controls="panel-search">' + icon('qr_code_2') + 'Kode Tagihan</button>' +
        '</div>' +
        '<form id="panel-search" role="tabpanel" novalidate style="margin-top:24px"></form>' +
      '</section>' +
      '<div id="tuition-result" aria-live="polite"></div>' +
      '<section class="info-box" aria-labelledby="tinfo"><span class="info-ico">' + icon('info') + '</span><div>' +
        '<h3 id="tinfo">Informasi Pembayaran Kuliah</h3><ul>' +
        '<li>Anda dapat memilih lebih dari satu cicilan dalam satu transaksi; biaya admin hanya dikenakan sekali.</li>' +
        '<li>Cicilan yang sudah lunas tidak dapat dipilih kembali.</li>' +
        '<li>Gunakan tab Kode Tagihan untuk membayar tagihan spesifik seperti UTS, UAS, atau praktikum.</li>' +
        '<li>NIM, nama, dan nominal adalah data contoh untuk simulasi akademik.</li></ul></div></section>' +
    '</div>';

    const form = main.querySelector('#panel-search');
    const result = main.querySelector('#tuition-result');

    /* ---------------- Mode (tab) ---------------- */
    function setMode(mode, focus) {
      state.mode = mode;
      main.querySelectorAll('[data-mode]').forEach((t) => {
        const on = t.dataset.mode === mode;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus();
      });
      form.setAttribute('aria-labelledby', 'tab-' + mode);
      drawForm();
      clearResult();
      const h = mode === 'kode' ? '#/kuliah/kode' : '#/kuliah';
      if (location.hash !== h) history.replaceState(null, '', h);
    }
    main.querySelectorAll('[data-mode]').forEach((t) => t.addEventListener('click', () => setMode(t.dataset.mode)));
    main.querySelector('[role="tablist"]').addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); setMode(state.mode === 'nim' ? 'kode' : 'nim', true); }
    });

    function drawForm() {
      const nim = state.mode === 'nim';
      form.innerHTML = '<div class="field-row" style="flex-wrap:wrap">' +
        (nim ? '<div class="field" style="flex:1.2;min-width:220px"><label for="univ">Perguruan Tinggi</label><div class="input-wrap select-wrap">' + icon('account_balance') +
          '<select class="select" id="univ">' + D.UNIVERSITIES.map((u) => '<option value="' + u.code + '">' + esc(u.name) + '</option>').join('') + '</select></div>' +
          '<p class="field-msg">Data kampus simulasi.</p></div>' : '') +
        '<div class="field" style="min-width:220px"><label for="tq">' + (nim ? 'Nomor Induk Mahasiswa' : 'Kode Tagihan') + '</label>' +
          '<div class="input-wrap">' + icon(nim ? 'badge' : 'qr_code_2') +
          '<input class="input" id="tq" type="text" inputmode="numeric" autocomplete="off" maxlength="' + (nim ? 14 : 17) + '" placeholder="' + (nim ? 'Contoh: 231011401029' : 'Contoh: 986248962486438') + '" aria-describedby="tq-msg"></div>' +
          '<p class="field-msg" id="tq-msg">' + (nim ? 'Masukkan 12 digit NIM yang terdaftar.' : 'Masukkan 15 digit kode tagihan.') + '</p></div>' +
        '<button class="btn btn-primary" type="submit" id="tq-btn" style="margin-top:25px;height:48px">' + icon('search') + (nim ? 'Lihat Tagihan Semester' : 'Cek Kode Tagihan') + '</button>' +
      '</div>';
      const inp = form.querySelector('#tq');
      inp.addEventListener('input', () => {
        const r = validate(inp.value, false);
        UI.setFieldState(inp, form.querySelector('#tq-msg'), r.msg, r.level);
        clearResult();
      });
    }

    function validate(raw, submit) {
      const nim = state.mode === 'nim';
      const len = nim ? 12 : 15;
      const label = nim ? 'NIM' : 'Kode tagihan';
      const v = raw.trim();
      if (!v) return { ok: false, msg: submit ? label + ' wajib diisi.' : (nim ? 'Masukkan 12 digit NIM yang terdaftar.' : 'Masukkan 15 digit kode tagihan.'), level: submit ? 'error' : null };
      if (/\D/.test(v)) return { ok: false, msg: label + ' hanya boleh berisi angka.', level: 'error' };
      if (v.length > len) return { ok: false, msg: label + ' harus tepat ' + len + ' digit (saat ini ' + v.length + ').', level: 'error' };
      if (v.length < len) return { ok: false, msg: submit ? label + ' harus tepat ' + len + ' digit (saat ini ' + v.length + ').' : v.length + '/' + len + ' digit', level: submit ? 'error' : null };
      return { ok: true, msg: 'Format ' + label + ' valid.', level: 'success' };
    }

    form.addEventListener('submit', (e) => { e.preventDefault(); search(); });

    async function search() {
      const inp = form.querySelector('#tq'), msg = form.querySelector('#tq-msg'), btn = form.querySelector('#tq-btn');
      const r = validate(inp.value, true);
      UI.setFieldState(inp, msg, r.msg, r.level);
      if (!r.ok) { inp.focus(); UI.toast(r.msg, 'error'); return; }
      const v = inp.value.trim();
      const mode = state.mode;
      const token = ++state.req;
      result.innerHTML = '<div class="card"><div class="result-loading" role="status" style="margin:0"><span class="spinner spinner-lg" aria-hidden="true"></span><span>' +
        (mode === 'nim' ? 'Mengambil data tagihan semester...' : 'Mencari kode tagihan...') + '</span></div>' +
        '<div class="skeleton-list" aria-hidden="true"><div class="skeleton"></div><div class="skeleton" style="width:85%"></div><div class="skeleton" style="width:70%"></div></div></div>';
      UI.setButtonLoading(btn, true, 'Mencari...');
      await U.fakeLatency();
      if (token !== state.req || mode !== state.mode || !document.contains(btn)) return;
      UI.setButtonLoading(btn, false);

      if (mode === 'nim') {
        if (!D.STUDENTS[v]) return notFound('NIM ' + v + ' tidak terdaftar', 'Pastikan NIM sudah benar. Contoh NIM terdaftar: 231011401029.');
        state.nim = v; state.selected = new Set();
        drawStudent();
        UI.toast('Data tagihan semester ditemukan.', 'success');
      } else {
        if (!D.BILL_CODES[v]) return notFound('Kode tagihan ' + v + ' tidak terdaftar', 'Periksa kembali kode tagihan Anda. Contoh: 986248962486438.');
        state.code = v;
        drawCode();
        UI.toast(S.isCodePaid(v) ? 'Kode tagihan ditemukan — status sudah lunas.' : 'Kode tagihan ditemukan.', S.isCodePaid(v) ? 'info' : 'success');
      }
    }

    function notFound(title, text) {
      result.innerHTML = '<div class="card"><div class="notice err" role="alert">' + icon('person_off') + '<div><strong>' + esc(title) + '</strong>' + esc(text) + '</div></div></div>';
      UI.toast(title + '.', 'error');
    }

    function clearResult() {
      state.req++;
      state.nim = null; state.code = null; state.selected = new Set();
      const btn = form.querySelector('#tq-btn');
      if (btn) UI.setButtonLoading(btn, false);
      result.innerHTML = '';
    }

    /* ---------------- Tampilan daftar cicilan (NIM) ---------------- */
    function drawStudent() {
      const st = D.STUDENTS[state.nim];
      result.innerHTML =
        '<div class="student-strip" style="margin-bottom:24px">' +
          '<span class="cat-icon">' + icon('school') + '</span>' +
          '<dl><div><dt>Nama Mahasiswa</dt><dd>' + esc(st.name) + '</dd></div><div><dt>NIM</dt><dd>' + esc(state.nim) + '</dd></div>' +
          '<div><dt>Program Studi</dt><dd>' + esc(st.program) + '</dd></div><div><dt>Semester</dt><dd>' + esc(st.semester) + '</dd></div></dl>' +
          '<span class="badge badge-success"><span class="dot" aria-hidden="true"></span>Mahasiswa Aktif</span>' +
        '</div>' +
        '<div class="layout-2">' +
          '<section class="card" aria-labelledby="list-title">' +
            '<h2 class="card-title" id="list-title" style="margin-bottom:16px">' + icon('receipt_long') + 'Daftar Tagihan Semester</h2>' +
            '<div id="spp-progress" style="margin-bottom:20px"></div>' +
            '<div class="table-wrap sppt-wrap"><table class="table sppt-table"><caption class="sr-only">Daftar cicilan SPP ' + esc(st.semester) + '</caption><thead><tr>' +
              '<th class="center" style="width:52px"><input type="checkbox" class="cb" id="sel-all" aria-label="Pilih semua cicilan yang belum lunas">' +
              '<label class="sel-all-text" for="sel-all" aria-hidden="true">Pilih semua yang belum lunas</label></th>' +
              '<th style="width:56px">No.</th><th>Deskripsi Tagihan</th><th class="num">Jumlah</th><th class="num">Status</th></tr></thead>' +
              '<tbody id="spp-rows"></tbody></table></div>' +
            '<div class="stat-mini-grid" id="spp-stats" style="margin-top:20px"></div>' +
          '</section>' +
          '<aside class="card sticky-aside" aria-labelledby="spp-sum-title"><div id="spp-summary"></div></aside>' +
        '</div>';

      result.querySelector('#sel-all').addEventListener('change', (e) => {
        const unpaid = unpaidNos();
        state.selected = e.target.checked ? new Set(unpaid) : new Set();
        syncStudent();
      });
      result.querySelector('#spp-rows').addEventListener('change', (e) => {
        const cb = e.target.closest('input[data-no]');
        if (!cb) return;
        const no = Number(cb.dataset.no);
        if (S.isInstallmentPaid(state.nim, no)) { cb.checked = false; return; }
        if (cb.checked) state.selected.add(no); else state.selected.delete(no);
        syncStudent();
      });
      syncStudent();
    }

    const unpaidNos = () => D.STUDENTS[state.nim].installments.filter((i) => !S.isInstallmentPaid(state.nim, i.no)).map((i) => i.no);

    /** Render ulang baris, progress, ringkasan sesuai state.selected. */
    function syncStudent() {
      const st = D.STUDENTS[state.nim];
      const list = st.installments.map((i) => Object.assign({}, i, { paid: S.isInstallmentPaid(state.nim, i.no) }));
      const paidCount = list.filter((i) => i.paid).length;
      const total = list.reduce((a, i) => a + i.amount, 0);
      const paidAmt = list.filter((i) => i.paid).reduce((a, i) => a + i.amount, 0);
      const unpaid = list.filter((i) => !i.paid);

      result.querySelector('#spp-rows').innerHTML = list.map((i) => {
        const sel = state.selected.has(i.no);
        const id = 'inst-' + i.no;
        return '<tr class="' + (i.paid ? 'is-paid' : '') + (sel ? ' is-selected' : '') + '">' +
          '<td class="center"><input type="checkbox" class="cb" id="' + id + '" data-no="' + i.no + '"' + (i.paid ? ' disabled' : '') + (sel ? ' checked' : '') +
            ' aria-label="' + esc(i.desc) + (i.paid ? ' (sudah lunas)' : '') + '"></td>' +
          '<td>' + i.no + '</td>' +
          '<td><label class="row-label" for="' + id + '">' + esc(i.desc) + '<span class="sr-only"> — ' + esc(i.longDesc) + '</span></label></td>' +
          '<td class="num">' + U.rupiah(i.amount) + '</td>' +
          '<td class="num">' + UI.badge(i.paid ? 'paid' : 'unpaid') + '</td></tr>';
      }).join('');

      const all = result.querySelector('#sel-all');
      all.disabled = unpaid.length === 0;
      all.checked = unpaid.length > 0 && state.selected.size === unpaid.length;
      all.indeterminate = state.selected.size > 0 && state.selected.size < unpaid.length;

      const pct = U.percent(paidCount, list.length);
      result.querySelector('#spp-progress').innerHTML =
        '<div class="progress-head"><span>' + paidCount + ' dari ' + list.length + ' cicilan telah lunas</span><strong>' + String(pct).replace('.', ',') + '%</strong></div>' +
        '<div class="progress" role="progressbar" aria-label="Progres pelunasan" aria-valuemin="0" aria-valuemax="' + list.length + '" aria-valuenow="' + paidCount + '"><span style="width:' + pct + '%"></span></div>';

      result.querySelector('#spp-stats').innerHTML =
        '<div class="stat-mini"><span>Total Tagihan Semester</span><strong>' + U.rupiah(total) + '</strong></div>' +
        '<div class="stat-mini"><span>Sudah Dibayar</span><strong class="text-success">' + U.rupiah(paidAmt) + '</strong></div>' +
        '<div class="stat-mini"><span>Sisa Tagihan</span><strong>' + U.rupiah(total - paidAmt) + '</strong></div>';

      drawSppSummary(list);
    }

    function drawSppSummary(list) {
      const box = result.querySelector('#spp-summary');
      const chosen = list.filter((i) => state.selected.has(i.no));
      const allPaid = list.every((i) => i.paid);
      const n = chosen.length;
      const t = U.sumTotal(chosen, n ? D.ADMIN_FEE.spp : 0);
      box.innerHTML =
        '<div class="card-head" style="margin-bottom:12px"><h2 class="card-title" id="spp-sum-title">Rincian Pembayaran</h2>' +
          '<span class="badge badge-primary">' + n + ' Cicilan Dipilih</span></div>' +
        (n
          ? '<dl class="kv compact">' + chosen.map((i) => '<div class="kv-row"><dt>' + esc(i.desc) + '</dt><dd>' + U.rupiah(i.amount) + '</dd></div>').join('') + '</dl>' +
            '<hr class="card-sep" style="margin:12px 0">' +
            '<dl class="kv compact"><div class="kv-row"><dt>Subtotal</dt><dd>' + U.rupiah(t.subtotal) + '</dd></div><div class="kv-row"><dt>Biaya Admin</dt><dd>' + U.rupiah(t.admin) + '</dd></div></dl>'
          : '<p class="placeholder" style="padding:16px 0">' + (allPaid ? 'Semua cicilan semester ini sudah lunas. 🎉' : 'Belum ada cicilan dipilih. Centang cicilan yang ingin dibayar.') + '</p>') +
        '<div class="total-row" style="margin-bottom:20px"><span class="k">Total Pembayaran</span><span class="v" aria-live="polite">' + U.rupiah(t.total) + '</span></div>' +
        '<button class="btn btn-primary btn-block" type="button" id="spp-go"' + (n ? '' : ' disabled aria-disabled="true"') + '>Lanjutkan Pembayaran ' + icon('arrow_forward') + '</button>' +
        '<button class="btn btn-ghost btn-block" type="button" id="spp-clear" style="margin-top:8px"' + (n ? '' : ' disabled') + '>Batalkan Pilihan</button>' +
        '<p class="sim-note">' + icon('verified_user') + 'Transaksi ini merupakan simulasi pembayaran.</p>';

      box.querySelector('#spp-clear').addEventListener('click', () => { state.selected = new Set(); syncStudent(); UI.toast('Pilihan cicilan dibatalkan.', 'info', 2000); });
      box.querySelector('#spp-go').addEventListener('click', () => {
        if (!state.selected.size) { UI.toast('Pilih minimal satu cicilan.', 'error'); return; }
        const out = FP.checkout.create({ type: 'spp', nim: state.nim, installments: Array.from(state.selected) });
        if (!out.ok) { UI.toast(out.error, 'error'); syncStudent(); return; }
        FP.app.navigate('#/checkout');
      });
    }

    /* ---------------- Tampilan kode tagihan ---------------- */
    function drawCode() {
      const c = D.BILL_CODES[state.code];
      const st = D.STUDENTS[c.nim];
      const paid = S.isCodePaid(state.code);
      const t = U.sumTotal([{ amount: c.amount }], D.ADMIN_FEE.sppCode);
      result.innerHTML = '<div class="layout-2">' +
        '<section class="card" aria-labelledby="code-title">' +
          '<div class="card-head"><h2 class="card-title" id="code-title">' + icon('description') + 'Detail Tagihan</h2>' + UI.badge(paid ? 'paid' : 'unpaid') + '</div>' +
          '<div class="notice" style="margin-bottom:12px">' + icon('qr_code_2') + '<div><strong class="num">' + esc(state.code) + ' | ' + esc(c.type) + ' | Semester ' + esc(c.semester) + ' | ' + (paid ? 'Lunas' : 'Belum Lunas') + '</strong>' + esc(c.note) + '</div></div>' +
          '<dl class="kv">' +
            '<div class="kv-row"><dt>Kode Tagihan</dt><dd>' + esc(state.code) + '</dd></div>' +
            '<div class="kv-row"><dt>Jenis Tagihan</dt><dd>' + esc(c.type) + '</dd></div>' +
            '<div class="kv-row"><dt>Semester</dt><dd>' + esc(c.semester) + '</dd></div>' +
            '<div class="kv-row"><dt>Nama Mahasiswa</dt><dd>' + esc(st ? st.name : '-') + '</dd></div>' +
            '<div class="kv-row"><dt>NIM</dt><dd>' + esc(c.nim) + '</dd></div>' +
            '<div class="kv-row"><dt>Program Studi</dt><dd>' + esc(st ? st.program : '-') + '</dd></div>' +
            '<div class="kv-row"><dt>Jatuh Tempo</dt><dd>' + esc(U.isoDateLong(c.dueDate)) + '</dd></div>' +
            '<div class="kv-row"><dt>Status</dt><dd>' + UI.badge(paid ? 'paid' : 'unpaid') + '</dd></div>' +
          '</dl>' +
        '</section>' +
        '<aside class="card sticky-aside" aria-labelledby="code-sum"><h2 class="card-title" id="code-sum" style="margin-bottom:12px">Rincian Pembayaran</h2>' +
          '<dl class="kv compact"><div class="kv-row"><dt>' + esc(c.type) + '</dt><dd>' + U.rupiah(c.amount) + '</dd></div>' +
          '<div class="kv-row"><dt>Biaya Admin</dt><dd>' + U.rupiah(t.admin) + '</dd></div></dl>' +
          '<div class="total-row" style="margin-bottom:20px"><span class="k">Total Pembayaran</span><span class="v">' + U.rupiah(t.total) + '</span></div>' +
          (paid
            ? '<div class="notice ok" style="margin-bottom:12px">' + icon('task_alt') + '<div><strong>Tagihan sudah lunas</strong>Kode tagihan ini tidak dapat dibayar lagi.</div></div><button class="btn btn-primary btn-block" type="button" disabled>Tagihan Sudah Lunas</button>'
            : '<button class="btn btn-primary btn-block" type="button" id="code-go">Lanjutkan Pembayaran ' + icon('arrow_forward') + '</button>') +
          '<p class="sim-note">' + icon('verified_user') + 'Nominal merupakan data dummy untuk simulasi.</p>' +
        '</aside></div>';
      const go = result.querySelector('#code-go');
      if (go) go.addEventListener('click', () => {
        const out = FP.checkout.create({ type: 'spp-code', code: state.code });
        if (!out.ok) { UI.toast(out.error, 'error'); return; }
        FP.app.navigate('#/checkout');
      });
    }

    setMode(state.mode);
    if (hand && hand.value) {
      const inp = form.querySelector('#tq');
      inp.value = hand.value;
      if (hand.auto) search();
    }
    return () => { state.req++; };
  }

  return { nav: 'kuliah', title: 'Biaya Kuliah', render };
})();
