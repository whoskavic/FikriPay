/* =========================================================================
 * FikriPay — views/history.js  (referensi 08-history)
 * Riwayat Transaksi dari localStorage: ringkasan, filter (cari, bulan,
 * layanan, metode, status) + reset, tabel/kartu mobile, pagination,
 * keadaan kosong, hapus riwayat (modal konfirmasi), statistik 6 bulan.
 * ========================================================================= */
FP.views = FP.views || {};

FP.views.history = (function () {
  'use strict';
  const D = FP.data, U = FP.utils, UI = FP.ui, S = FP.storage;
  const esc = U.escapeHtml, icon = UI.icon;
  const PAGE_SIZE = 8;

  const SERVICE_FILTER = [
    { v: 'pln', l: 'Listrik PLN' }, { v: 'pdam', l: 'Air PDAM' }, { v: 'internet', l: 'Internet' }, { v: 'seminar', l: 'Seminar' },
    { v: 'kuliah', l: 'Biaya Kuliah' }, { v: 'pulsa', l: 'Pulsa' }, { v: 'data', l: 'Paket Data' }
  ];

  function render(main) {
    const f = { q: '', month: '', service: '', method: '', status: '', page: 1 };
    let all = S.getTransactions();
    const nowKey = U.monthKey(new Date());

    main.innerHTML = '<div class="view">' +
      UI.pageHead({ crumbs: [{ label: 'Beranda', href: '#/beranda' }, { label: 'Riwayat' }], title: 'Riwayat Transaksi', desc: 'Pantau dan kelola seluruh transaksi Anda.' }) +
      '<section class="stats" id="stats" aria-label="Ringkasan transaksi"></section>' +
      '<section class="card history-card" aria-labelledby="list-title">' +
        '<div class="card-pad"><h2 class="section-title" id="list-title" style="margin-bottom:16px">Daftar Transaksi</h2>' +
          '<form class="filters" id="filters" role="search" aria-label="Filter riwayat transaksi">' +
            '<div class="input-wrap search">' + icon('search') + '<label class="sr-only" for="f-q">Cari transaksi</label>' +
              '<input class="input" id="f-q" type="search" placeholder="Cari ID, layanan, nama, nomor..." autocomplete="off"></div>' +
            sel('f-month', 'Filter bulan', '<option value="">Semua Bulan</option>', 'calendar_month') +
            sel('f-service', 'Filter layanan', '<option value="">Semua Layanan</option>' + SERVICE_FILTER.map((s) => '<option value="' + s.v + '">' + s.l + '</option>').join('')) +
            sel('f-method', 'Filter metode', '<option value="">Semua Metode</option>' + Object.keys(D.METHODS).map((k) => '<option value="' + k + '">' + D.METHODS[k].label + '</option>').join('')) +
            sel('f-status', 'Filter status', '<option value="">Semua Status</option><option value="success">Berhasil</option><option value="pending">Menunggu</option><option value="failed">Gagal</option>') +
            '<button class="btn btn-secondary" type="button" id="f-reset">Reset Filter</button>' +
          '</form></div>' +
        '<div id="list"></div>' +
      '</section>' +
      '<section class="card" aria-labelledby="chart-title">' +
        '<div class="card-head"><h2 class="section-title" id="chart-title">Statistik Pengeluaran</h2>' +
          '<div class="select-wrap sm"><label class="sr-only" for="chart-month">Bulan akhir grafik</label><select class="select select-sm" id="chart-month">' +
          Array.from({ length: 12 }, (_, i) => U.shiftMonth(nowKey, -i)).map((k) => '<option value="' + k + '">s.d. ' + U.monthLabel(k) + '</option>').join('') +
          '</select></div></div>' +
        '<p class="muted small" style="margin-bottom:16px" id="chart-sub"></p>' +
        '<div id="chart"></div>' +
      '</section>' +
    '</div>';

    function sel(id, label, options, ico) {
      return '<div class="select-wrap' + (ico ? ' input-wrap' : '') + '">' + (ico ? icon(ico) : '') + '<label class="sr-only" for="' + id + '">' + label + '</label>' +
        '<select class="select" id="' + id + '">' + options + '</select></div>';
    }

    const form = main.querySelector('#filters');
    const monthSel = main.querySelector('#f-month');

    function fillMonths() {
      const keys = Array.from(new Set(all.map((t) => U.monthKey(t.createdAt)))).sort().reverse();
      monthSel.innerHTML = '<option value="">Semua Bulan</option>' + keys.map((k) => '<option value="' + k + '">' + U.monthLabel(k, true) + '</option>').join('');
      monthSel.value = keys.includes(f.month) ? f.month : '';
      f.month = monthSel.value;
    }

    function filtered() {
      const q = f.q.trim().toLowerCase();
      return all.filter((t) => {
        if (f.month && U.monthKey(t.createdAt) !== f.month) return false;
        if (f.service) {
          const cat = t.category === 'spp' || t.category === 'spp-code' ? 'kuliah' : t.category;
          if (cat !== f.service) return false;
        }
        if (f.method && t.method !== f.method) return false;
        if (f.status && t.status !== f.status) return false;
        if (q) {
          const hay = [t.id, t.title, UI.methodLabel(t), D.CATEGORIES[t.category].label, t.paymentCode || ''].concat(t.details.map((d) => d.value)).join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    function drawStats(list) {
      const ok = list.filter((t) => t.status === 'success');
      const spend = ok.reduce((a, t) => a + t.total, 0);
      const card = (tone, ic, label, value) => '<div class="card stat"><span class="cat-icon tone-' + tone + '">' + icon(ic) + '</span><div><p class="stat-label">' + label + '</p><p class="stat-value">' + value + '</p></div></div>';
      main.querySelector('#stats').innerHTML =
        card('primary', 'account_balance_wallet', 'Total Pengeluaran', U.rupiah(spend)) +
        card('primary', 'receipt_long', 'Total Transaksi', list.length + ' Transaksi') +
        card('success', 'check_circle', 'Transaksi Berhasil', ok.length + ' Transaksi');
    }

    function drawList() {
      const list = filtered();
      drawStats(list);
      const box = main.querySelector('#list');
      if (!all.length) {
        box.innerHTML = '<div style="border-top:1px solid var(--border)">' + UI.emptyState({ iconName: 'receipt_long', title: 'Riwayat transaksi kosong',
          text: 'Belum ada transaksi tersimpan. Transaksi yang berhasil akan muncul di sini.',
          actionHtml: '<a class="btn btn-primary" href="#/tagihan">Mulai Transaksi</a>' }) + '</div>';
        return;
      }
      if (!list.length) {
        box.innerHTML = '<div style="border-top:1px solid var(--border)">' + UI.emptyState({ iconName: 'filter_alt_off', title: 'Tidak ada transaksi yang cocok',
          text: 'Coba ubah kata kunci atau filter yang digunakan.', actionHtml: '<button class="btn btn-soft" type="button" id="empty-reset">Reset Filter</button>' }) + '</div>';
        box.querySelector('#empty-reset').addEventListener('click', resetFilters);
        return;
      }
      const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
      f.page = Math.min(Math.max(1, f.page), pages);
      const start = (f.page - 1) * PAGE_SIZE;
      const rows = list.slice(start, start + PAGE_SIZE);

      box.innerHTML =
        '<div class="table-wrap"><table class="table"><caption class="sr-only">Daftar transaksi, halaman ' + f.page + ' dari ' + pages + '</caption><thead><tr>' +
          '<th scope="col">ID Transaksi</th><th scope="col">Tanggal</th><th scope="col">Layanan</th><th scope="col">Metode Pembayaran</th>' +
          '<th scope="col" class="num">Total</th><th scope="col" class="center">Status</th><th scope="col" class="num">Aksi</th></tr></thead><tbody>' +
          rows.map((t) => '<tr>' +
            '<td><span class="tx-id">' + esc(t.id) + '</span></td>' +
            '<td class="num" style="white-space:nowrap">' + U.dateTimeShort(t.createdAt) + '</td>' +
            '<td><span class="svc-cell">' + UI.catIcon(t.category, 'sm') + esc(t.title) + '</span></td>' +
            '<td>' + esc(UI.methodLabel(t)) + '</td>' +
            '<td class="num" style="font-weight:600">' + U.rupiah(t.total) + '</td>' +
            '<td class="center">' + UI.badge(t.status) + '</td>' +
            '<td><div class="row-actions"><a class="link-btn" href="#/struk/' + encodeURIComponent(t.id) + '">Lihat Detail<span class="sr-only"> ' + esc(t.id) + '</span></a>' +
              '<a class="icon-btn sm" href="#/struk/' + encodeURIComponent(t.id) + '" aria-label="Buka struk ' + esc(t.id) + ' untuk cetak" title="Buka struk untuk cetak/unduh">' + icon('download') + '</a></div></td>' +
          '</tr>').join('') + '</tbody></table></div>' +
        '<div class="history-cards">' + rows.map((t) =>
          '<a class="tx-row" href="#/struk/' + encodeURIComponent(t.id) + '"><div class="tx-main">' + UI.catIcon(t.category) +
          '<div style="min-width:0"><p class="tx-title">' + esc(t.title) + '</p><p class="tx-meta">' + U.dateTimeShort(t.createdAt) + ' • ' + esc(UI.methodLabel(t)) + '</p><p class="tx-meta">' + esc(t.id) + '</p></div></div>' +
          '<div class="tx-side"><span class="tx-amount">' + U.rupiah(t.total) + '</span>' + UI.badge(t.status) + '</div></a>').join('') + '</div>' +
        '<div class="table-foot"><div class="table-foot-left"><span>Menampilkan ' + (start + 1) + '–' + (start + rows.length) + ' dari ' + list.length + ' transaksi</span>' +
          '<button class="btn btn-outline-danger" type="button" id="clear-history">' + icon('delete') + 'Hapus Riwayat</button></div>' +
          '<nav class="pager" aria-label="Halaman riwayat">' +
            '<button type="button" data-page="' + (f.page - 1) + '" aria-label="Halaman sebelumnya"' + (f.page <= 1 ? ' disabled' : '') + '>' + icon('chevron_left') + '</button>' +
            Array.from({ length: pages }, (_, i) => '<button type="button" data-page="' + (i + 1) + '"' + (i + 1 === f.page ? ' aria-current="page"' : '') + ' aria-label="Halaman ' + (i + 1) + '">' + (i + 1) + '</button>').join('') +
            '<button type="button" data-page="' + (f.page + 1) + '" aria-label="Halaman berikutnya"' + (f.page >= pages ? ' disabled' : '') + '>' + icon('chevron_right') + '</button>' +
          '</nav></div>';

      box.querySelectorAll('[data-page]').forEach((b) => b.addEventListener('click', () => { f.page = Number(b.dataset.page); drawList(); main.querySelector('#list-title').scrollIntoView({ block: 'start' }); }));
      box.querySelector('#clear-history').addEventListener('click', clearHistory);
    }

    async function clearHistory() {
      const ok = await UI.confirmDialog({
        title: 'Hapus seluruh riwayat?', danger: true, iconName: 'delete', confirmLabel: 'Hapus Riwayat',
        message: 'Semua ' + all.length + ' transaksi akan dihapus dari riwayat. Status tagihan yang sudah lunas tetap lunas. Tindakan ini tidak dapat dibatalkan.'
      });
      if (!ok) return;
      S.clearTransactions();
      all = S.getTransactions();
      f.page = 1;
      fillMonths(); drawList(); drawChart();
      UI.toast('Riwayat transaksi berhasil dihapus.', 'success');
    }

    function drawChart() {
      const key = main.querySelector('#chart-month').value;
      const series = UI.monthlySpending(all, key, 6);
      const sum = series.reduce((a, s) => a + s.total, 0);
      main.querySelector('#chart-sub').textContent = 'Total 6 bulan (' + U.monthLabel(series[0].key) + ' – ' + U.monthLabel(key) + '): ' + U.rupiah(sum);
      main.querySelector('#chart').innerHTML = UI.barChart(series, { withAxis: true, height: 240 });
    }

    function resetFilters() {
      form.querySelectorAll('input, select').forEach((el) => { el.value = ''; });
      Object.assign(f, { q: '', month: '', service: '', method: '', status: '', page: 1 });
      drawList();
    }

    main.querySelector('#f-q').addEventListener('input', U.debounce((e) => { f.q = e.target.value; f.page = 1; drawList(); }, 200));
    [['#f-month', 'month'], ['#f-service', 'service'], ['#f-method', 'method'], ['#f-status', 'status']].forEach(([s, k]) =>
      main.querySelector(s).addEventListener('change', (e) => { f[k] = e.target.value; f.page = 1; drawList(); }));
    main.querySelector('#f-reset').addEventListener('click', () => { resetFilters(); UI.toast('Filter direset.', 'info', 1600); });
    form.addEventListener('submit', (e) => e.preventDefault());
    main.querySelector('#chart-month').addEventListener('change', drawChart);

    fillMonths(); drawList(); drawChart();
    return null;
  }

  return { nav: 'riwayat', title: 'Riwayat Transaksi', render };
})();
