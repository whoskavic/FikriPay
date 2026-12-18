/* =========================================================================
 * FikriPay — ui.js
 * Komponen UI bersama: toast, modal aksesibel, loading tombol, error field,
 * badge, breadcrumb/header halaman, stepper, empty state, grafik batang.
 * ========================================================================= */
window.FP = window.FP || {};

FP.ui = (function () {
  'use strict';
  const { escapeHtml: esc, rupiah } = FP.utils;

  /**
   * Glyph pengganti bila font ikon (CDN) gagal dimuat — ditampilkan oleh
   * CSS .icons-fallback .ms[data-fb]::before. Mencakup ikon layanan beranda.
   */
  const ICON_FB = {
    bolt: '⚡', water_drop: '💧', router: '📶', wifi: '📶', confirmation_number: '🎫', school: '🎓',
    smartphone: '📱', signal_cellular_alt: '📶', receipt_long: '🧾', receipt: '🧾', account_balance: '🏦',
    account_balance_wallet: '👛', qr_code_2: '▦', qr_code_scanner: '▦', storefront: '🏪', content_copy: '⧉',
    check_circle: '✓', check: '✓', task_alt: '✓', close: '✕', arrow_forward: '→', print: '🖨', picture_as_pdf: '⤓',
    download: '⤓', search: '⌕', info: 'ℹ', error: '!', warning: '⚠', schedule: '⏱', timer: '⏱', timer_off: '⏱',
    location_on: '📍', payments: '💳', delete: '🗑', help: '?', home: '⌂', verified_user: '🛡', cancel: '✕',
    autorenew: '↻', hourglass_top: '⏳', sync_problem: '!', shopping_cart: '🛒'
  };

  /** Ikon Material Symbols (dekoratif). */
  const icon = (name, cls = '') => '<span class="ms ' + cls + '" aria-hidden="true"' +
    (ICON_FB[name] ? ' data-fb="' + ICON_FB[name] + '"' : '') + '>' + esc(name) + '</span>';

  /* ---------------- Toast ---------------- */
  const TOAST_ICON = { success: 'check_circle', error: 'error', info: 'info', warning: 'warning' };
  /**
   * Tampilkan toast. Saat pindah halaman, router menghapus toast lama;
   * opts.carry=true membuat toast bertahan melewati SATU perpindahan halaman
   * (untuk pesan yang dipicu tepat sebelum navigasi, mis. "Pembayaran dibatalkan").
   */
  function toast(message, type = 'info', timeout = 3800, opts = {}) {
    const region = document.getElementById('toast-region');
    if (!region) return;
    const el = document.createElement('div');
    el.className = 'toast toast-' + type;
    if (opts.carry) el.dataset.carry = '1';
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = icon(TOAST_ICON[type] || 'info') + '<p>' + esc(message) + '</p>' +
      '<button type="button" class="toast-close" aria-label="Tutup notifikasi">' + icon('close') + '</button>';
    const close = () => { el.classList.add('leaving'); setTimeout(() => el.remove(), 200); };
    el.querySelector('.toast-close').addEventListener('click', close);
    region.appendChild(el);
    if (timeout) setTimeout(close, timeout);
  }

  /** Dipanggil router saat pindah halaman: hapus toast lama, kecuali yang ditandai carry (sekali). */
  function pruneToasts() {
    document.querySelectorAll('#toast-region .toast').forEach((t) => {
      if (t.dataset.carry) delete t.dataset.carry; else t.remove();
    });
  }

  /* ---------------- Modal (dialog aksesibel dengan focus trap) ---------------- */
  let lastFocus = null;
  let onKeydown = null;

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (!root || root.hidden) return;
    root.hidden = true;
    root.innerHTML = '';
    document.body.classList.remove('modal-open');
    if (onKeydown) document.removeEventListener('keydown', onKeydown);
    onKeydown = null;
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  /**
   * Buka modal.
   * @param {{title:string, body:string, icon?:string, tone?:string, actions?:Array<{label:string, variant?:string, value?:any, close?:boolean}>}} opts
   * @returns {Promise<any>} nilai action yang diklik (null bila ditutup)
   */
  function openModal(opts) {
    return new Promise((resolve) => {
      const root = document.getElementById('modal-root');
      lastFocus = document.activeElement;
      const actions = opts.actions || [{ label: 'Tutup', variant: 'primary', value: null }];
      root.innerHTML =
        '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-body">' +
          '<button type="button" class="icon-btn modal-x" data-close aria-label="Tutup dialog">' + icon('close') + '</button>' +
          (opts.icon ? '<div class="modal-icon tone-' + esc(opts.tone || 'primary') + '">' + icon(opts.icon) + '</div>' : '') +
          '<h2 id="modal-title" class="modal-title">' + esc(opts.title) + '</h2>' +
          '<div id="modal-body" class="modal-body">' + opts.body + '</div>' +
          '<div class="modal-actions">' + actions.map((a, i) =>
            '<button type="button" class="btn btn-' + esc(a.variant || 'secondary') + '" data-action="' + i + '">' + esc(a.label) + '</button>').join('') +
          '</div>' +
        '</div>';
      root.hidden = false;
      document.body.classList.add('modal-open');

      const finish = (value) => { closeModal(); resolve(value); };
      root.querySelectorAll('[data-action]').forEach((btn) => {
        btn.addEventListener('click', () => finish(actions[Number(btn.dataset.action)].value));
      });
      root.querySelector('[data-close]').addEventListener('click', () => finish(null));
      root.addEventListener('click', (e) => { if (e.target === root) finish(null); }, { once: true });

      onKeydown = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); finish(null); return; }
        if (e.key !== 'Tab') return;
        const f = root.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      };
      document.addEventListener('keydown', onKeydown);
      const primary = root.querySelector('.modal-actions .btn-primary, .modal-actions .btn-danger') || root.querySelector('[data-action]');
      (primary || root.querySelector('.modal')).focus();
    });
  }

  /** Dialog konfirmasi ya/tidak. */
  function confirmDialog({ title, message, confirmLabel = 'Ya, Lanjutkan', cancelLabel = 'Batal', danger = false, iconName = 'help' }) {
    return openModal({
      title, icon: iconName, tone: danger ? 'danger' : 'primary',
      body: '<p>' + esc(message) + '</p>',
      actions: [
        { label: cancelLabel, variant: 'secondary', value: false },
        { label: confirmLabel, variant: danger ? 'danger' : 'primary', value: true }
      ]
    }).then((v) => v === true);
  }

  /* ---------------- Loading pada tombol ---------------- */
  function setButtonLoading(btn, loading, text) {
    if (!btn) return;
    if (loading) {
      btn.dataset.label = btn.innerHTML;
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
      btn.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>' + esc(text || 'Memuat...') + '</span>';
    } else {
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
      if (btn.dataset.label) btn.innerHTML = btn.dataset.label;
    }
  }

  /* ---------------- Error field ---------------- */
  function setFieldState(input, msgEl, message, state) {
    if (!input) return;
    const wrap = input.closest('.field') || input.parentElement;
    wrap.classList.toggle('has-error', state === 'error');
    wrap.classList.toggle('has-success', state === 'success');
    input.setAttribute('aria-invalid', state === 'error' ? 'true' : 'false');
    if (msgEl) {
      msgEl.textContent = message || '';
      msgEl.className = 'field-msg' + (state ? ' is-' + state : '');
    }
  }

  /* ---------------- Fragmen HTML ---------------- */
  const BADGE = {
    paid: ['success', 'Lunas'], unpaid: ['warning', 'Belum Lunas'], success: ['success', 'Berhasil'],
    pending: ['warning', 'Menunggu'], failed: ['danger', 'Gagal'], expired: ['danger', 'Kedaluwarsa'], cancelled: ['neutral', 'Dibatalkan']
  };
  function badge(status, dot) {
    const [tone, label] = BADGE[status] || ['neutral', status];
    return '<span class="badge badge-' + tone + '">' + (dot ? '<span class="dot" aria-hidden="true"></span>' : '') + esc(label) + '</span>';
  }

  /** Breadcrumb + judul halaman. crumbs: [{label, href?}] */
  function pageHead({ crumbs, title, desc, aside = '' }) {
    const bc = '<nav class="breadcrumb" aria-label="Breadcrumb"><ol>' + crumbs.map((c, i) => {
      const last = i === crumbs.length - 1;
      return '<li>' + (last ? '<span aria-current="page">' + esc(c.label) + '</span>' : '<a href="' + esc(c.href) + '">' + esc(c.label) + '</a>') + '</li>';
    }).join('') + '</ol></nav>';
    return '<div class="page-head"><div>' + bc + '<h1 class="page-title">' + esc(title) + '</h1>' +
      (desc ? '<p class="page-desc">' + esc(desc) + '</p>' : '') + '</div>' + aside + '</div>';
  }

  /** Stepper checkout: step 1..3 */
  function stepper(active) {
    const steps = ['Detail Tagihan', 'Pembayaran', 'Selesai'];
    return '<ol class="stepper" aria-label="Tahapan transaksi">' + steps.map((s, i) => {
      const n = i + 1;
      const st = n < active ? 'done' : n === active ? 'active' : 'todo';
      return '<li class="step step-' + st + '"' + (st === 'active' ? ' aria-current="step"' : '') + '>' +
        '<span class="step-dot">' + (st === 'done' ? icon('check') : n) + '</span><span>' + s + '</span></li>';
    }).join('<li class="step-line" aria-hidden="true"></li>') + '</ol>';
  }

  function emptyState({ iconName = 'inbox', title, text, actionHtml = '' }) {
    return '<div class="empty-state">' + '<div class="empty-icon">' + icon(iconName) + '</div>' +
      '<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' + actionHtml + '</div>';
  }

  /** Ikon kategori bertint warna. */
  function catIcon(category, size = '') {
    const c = FP.data.CATEGORIES[category] || { icon: 'receipt', tone: 'primary' };
    return '<span class="cat-icon tone-' + c.tone + ' ' + size + '">' + icon(c.icon) + '</span>';
  }

  /** Label metode untuk transaksi, mis. "Virtual Account BCA". */
  function methodLabel(tx) {
    const m = FP.data.METHODS[tx.method];
    if (!m) return '-';
    if (tx.method === 'va' && tx.bank) {
      const b = FP.data.BANKS.find((x) => x.code === tx.bank);
      return m.label + ' ' + (b ? b.name : tx.bank);
    }
    return m.label;
  }

  /* ---------------- Grafik pengeluaran (CSS, tanpa library) ---------------- */
  /**
   * Total pengeluaran (status success) per bulan WIB untuk 6 bulan berakhir di endKey.
   * @returns {{key:string,label:string,total:number}[]}
   */
  function monthlySpending(transactions, endKey, count = 6) {
    const keys = [];
    for (let i = count - 1; i >= 0; i--) keys.push(FP.utils.shiftMonth(endKey, -i));
    const totals = Object.fromEntries(keys.map((k) => [k, 0]));
    transactions.forEach((tx) => {
      if (tx.status !== 'success') return;
      const k = FP.utils.monthKey(tx.createdAt);
      if (k in totals) totals[k] += tx.total;
    });
    return keys.map((k) => ({ key: k, label: FP.utils.MONTHS_SHORT[Number(k.slice(5)) - 1], total: totals[k] }));
  }

  /** Render grafik batang; bulan terakhir disorot. withAxis untuk sumbu Y. */
  function barChart(series, { withAxis = false, height = 176 } = {}) {
    const max = Math.max(...series.map((s) => s.total), 0);
    const niceMax = max <= 0 ? 1000000 : Math.ceil(max / 500000) * 500000;
    const axis = withAxis ? '<div class="chart-axis" aria-hidden="true">' + [4, 3, 2, 1, 0].map((i) =>
      '<span>' + rupiah((niceMax / 4) * i) + '</span>').join('') + '</div>' : '';
    const desc = series.map((s) => s.label + ': ' + rupiah(s.total)).join(', ');
    const bars = series.map((s, i) => {
      const pct = s.total > 0 ? Math.max(3, (s.total / niceMax) * 100) : 0;
      const hl = i === series.length - 1;
      return '<div class="bar-col' + (hl ? ' is-current' : '') + '">' +
        '<div class="bar-track"><div class="bar" style="height:' + pct.toFixed(1) + '%" title="' + esc(FP.utils.monthLabel(s.key, true) + ': ' + rupiah(s.total)) + '">' +
        '<span class="bar-tip">' + rupiah(s.total) + '</span></div></div>' +
        '<span class="bar-label">' + esc(s.label) + '</span></div>';
    }).join('');
    return '<figure class="chart' + (withAxis ? ' with-axis' : '') + '" style="--chart-h:' + height + 'px">' +
      '<figcaption class="sr-only">Grafik pengeluaran 6 bulan. ' + esc(desc) + '</figcaption>' + axis +
      '<div class="chart-plot"><div class="chart-grid" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>' +
      '<div class="chart-bars">' + bars + '</div></div></figure>';
  }

  return {
    icon, toast, pruneToasts, openModal, closeModal, confirmDialog, setButtonLoading, setFieldState,
    badge, pageHead, stepper, emptyState, catIcon, methodLabel, monthlySpending, barChart
  };
})();
