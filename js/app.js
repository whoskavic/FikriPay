/* =========================================================================
 * FikriPay — app.js
 * Titik masuk: router berbasis hash (#/view/param?query), header (nav aktif,
 * menu mobile, dropdown user), tema gelap/terang, dan fallback ikon.
 * ========================================================================= */
window.FP = window.FP || {};
FP.views = FP.views || {};

FP.app = (function () {
  'use strict';
  const S = FP.storage, UI = FP.ui;

  const main = document.getElementById('main');
  let cleanup = null;           // fungsi pembersih view aktif (timer, listener)
  let handoff = null;           // data yang diteruskan antar view (mis. dari Pembayaran Cepat)

  /* ---------------- Router ---------------- */
  const ROUTES = {
    beranda: 'home', tagihan: 'bills', kuliah: 'tuition', pulsa: 'topup', riwayat: 'history',
    checkout: 'checkout', pembayaran: 'payment', struk: 'receipt', bantuan: 'help'
  };

  function parseHash() {
    const raw = (location.hash || '').replace(/^#\/?/, '');
    const [path, qs] = raw.split('?');
    const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
    return { name: parts[0] || 'beranda', params: parts.slice(1), query: FP.utils.parseQuery(qs) };
  }

  function navigate(hash, data) {
    if (data !== undefined) handoff = data;
    if (location.hash === hash) render(); else location.hash = hash;
  }

  /** Ambil data titipan untuk view tertentu (sekali pakai). */
  function takeHandoff(view) {
    if (!handoff || handoff.view !== view) return null;
    const d = handoff; handoff = null; return d;
  }

  function render() {
    const route = parseHash();
    const key = ROUTES[route.name];
    const view = key && FP.views[key];
    if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { /* abaikan */ } }
    cleanup = null;
    UI.closeModal();
    closeMenus();
    // Toast milik halaman sebelumnya tidak relevan lagi (kecuali yang ditandai carry)
    UI.pruneToasts();

    if (!view) {
      main.innerHTML = '<div class="view"><div class="card">' + UI.emptyState({
        iconName: 'travel_explore', title: 'Halaman tidak ditemukan', text: 'Alamat yang Anda buka tidak tersedia di FikriPay.',
        actionHtml: '<a class="btn btn-primary" href="#/beranda">Kembali ke Beranda</a>'
      }) + '</div></div>';
      setActiveNav(null);
      document.title = 'Tidak ditemukan — FikriPay';
      return;
    }

    try {
      cleanup = view.render(main, route.params, route.query) || null;
    } catch (err) {
      console.error(err);
      main.innerHTML = '<div class="view"><div class="card">' + UI.emptyState({
        iconName: 'error', title: 'Terjadi kesalahan', text: 'Halaman gagal ditampilkan. Coba muat ulang atau reset data demo.',
        actionHtml: '<a class="btn btn-primary" href="#/beranda">Ke Beranda</a>'
      }) + '</div></div>';
    }
    const nav = typeof view.nav === 'function' ? view.nav(route.params) : view.nav;
    setActiveNav(nav);
    document.title = (view.title ? (typeof view.title === 'function' ? view.title(route.params) : view.title) + ' — ' : '') + 'FikriPay';
    window.scrollTo(0, 0);
  }

  function setActiveNav(nav) {
    document.querySelectorAll('[data-nav]').forEach((a) => {
      const on = a.dataset.nav === nav;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  /** Fokus ke konten utama setelah navigasi via keyboard (aksesibilitas). */
  function focusMain() { main.focus({ preventScroll: true }); }

  /* ---------------- Tema ---------------- */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const dark = theme === 'dark';
    const icon = document.getElementById('theme-icon');
    icon.textContent = dark ? 'light_mode' : 'dark_mode';
    icon.dataset.fb = dark ? '☀' : '☾';
    const btn = document.getElementById('theme-toggle');
    btn.setAttribute('aria-label', dark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap');
    btn.setAttribute('aria-pressed', String(dark));
  }

  /* ---------------- Menu header ---------------- */
  const userBtn = document.getElementById('user-btn');
  const userDrop = document.getElementById('user-dropdown');
  const menuBtn = document.getElementById('menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');

  function closeMenus() {
    userDrop.hidden = true; userBtn.setAttribute('aria-expanded', 'false');
    mobileNav.hidden = true; menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Buka menu navigasi');
    menuBtn.querySelector('.ms').textContent = 'menu';
  }

  function initHeader() {
    document.getElementById('theme-toggle').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      S.setTheme(next); applyTheme(next);
      UI.toast(next === 'dark' ? 'Mode gelap diaktifkan.' : 'Mode terang diaktifkan.', 'info', 1800);
    });

    userBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = userDrop.hidden;
      closeMenus();
      userDrop.hidden = !open;
      userBtn.setAttribute('aria-expanded', String(open));
      if (open) userDrop.querySelector('[role="menuitem"]').focus();
    });
    userDrop.addEventListener('keydown', (e) => {
      const items = Array.from(userDrop.querySelectorAll('[role="menuitem"]'));
      const i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
      if (e.key === 'Escape') { closeMenus(); userBtn.focus(); }
      if (e.key === 'Tab') closeMenus();
    });
    userDrop.addEventListener('click', (e) => { if (e.target.closest('a')) closeMenus(); });

    document.getElementById('reset-demo').addEventListener('click', async () => {
      closeMenus();
      const ok = await UI.confirmDialog({
        title: 'Reset data demo?', iconName: 'restart_alt', danger: true, confirmLabel: 'Reset Data',
        message: 'Riwayat, status lunas hasil simulasi, dan checkout aktif akan dikembalikan ke kondisi awal. Preferensi tema tetap disimpan.'
      });
      if (!ok) return;
      S.resetDemo();
      UI.toast('Data demo telah dikembalikan ke kondisi awal.', 'success', 3800, { carry: true });
      navigate('#/beranda');
    });

    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = mobileNav.hidden;
      closeMenus();
      mobileNav.hidden = !open;
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
      menuBtn.querySelector('.ms').textContent = open ? 'close' : 'menu';
      if (open) mobileNav.querySelector('a').focus();
    });
    mobileNav.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeMenus(); menuBtn.focus(); } });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.user-menu') && !e.target.closest('#mobile-nav') && !e.target.closest('#menu-toggle')) closeMenus();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !userDrop.hidden) { closeMenus(); userBtn.focus(); } });
  }

  /* ---------------- Fallback ikon bila font CDN gagal ---------------- */
  function checkIconFont() {
    if (!document.fonts || !document.fonts.load) return;
    const timer = setTimeout(() => document.documentElement.classList.add('icons-fallback'), 4000);
    document.fonts.load('20px "Material Symbols Outlined"', 'home').then((faces) => {
      if (faces && faces.length) { clearTimeout(timer); document.documentElement.classList.remove('icons-fallback'); }
      else { clearTimeout(timer); document.documentElement.classList.add('icons-fallback'); }
    }).catch(() => { clearTimeout(timer); document.documentElement.classList.add('icons-fallback'); });
  }

  /* ---------------- Start ---------------- */
  function start() {
    S.ensureSeed();
    applyTheme(S.getTheme() === 'dark' || document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
    initHeader();
    checkIconFont();
    window.addEventListener('hashchange', () => { render(); focusMain(); });
    // Sinkron antar-tab: riwayat/status lunas berubah di tab lain → segarkan view baca-saja
    window.addEventListener('storage', (e) => {
      if (e.key && e.key !== S.KEYS.transactions && e.key !== S.KEYS.paid) return;
      const name = parseHash().name;
      if (['beranda', 'riwayat', 'struk'].includes(name) && document.getElementById('modal-root').hidden) render();
    });
    if (!location.hash) history.replaceState(null, '', '#/beranda');
    render();
    S.takeProblems().forEach((msg) => UI.toast(msg, 'warning', 6000));
  }

  return { start, navigate, takeHandoff, render };
})();

document.addEventListener('DOMContentLoaded', FP.app.start);
