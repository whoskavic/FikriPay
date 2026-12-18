/* =========================================================================
 * FikriPay — utils.js
 * Fungsi bantu murni: format Rupiah/tanggal, sanitasi HTML, validasi,
 * deteksi operator, dan simulasi delay "API".
 * ========================================================================= */
window.FP = window.FP || {};

FP.utils = (function () {
  'use strict';

  const TZ = 'Asia/Jakarta';
  const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  /** Escape karakter HTML agar input pengguna aman dirender via innerHTML. */
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /** 252500 -> "Rp252.500" */
  function rupiah(n) {
    const num = Math.round(Number(n) || 0);
    return 'Rp' + num.toLocaleString('id-ID');
  }

  /** Bagian tanggal di zona WIB, aman di semua browser modern. */
  function wibParts(date) {
    const d = date instanceof Date ? date : new Date(date);
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false
    }).formatToParts(d);
    const get = (t) => Number(parts.find((p) => p.type === t).value);
    return { y: get('year'), m: get('month'), d: get('day'), h: get('hour') % 24, min: get('minute') };
  }

  const pad = (n, len = 2) => String(n).padStart(len, '0');

  /** "18 Desember 2026" */
  function dateLong(date) { const p = wibParts(date); return p.d + ' ' + MONTHS[p.m - 1] + ' ' + p.y; }
  /** "18 Des 2026" */
  function dateShort(date) { const p = wibParts(date); return p.d + ' ' + MONTHS_SHORT[p.m - 1] + ' ' + p.y; }
  /** "21:45 WIB" */
  function timeWib(date) { const p = wibParts(date); return pad(p.h) + ':' + pad(p.min) + ' WIB'; }
  /** "18 Des 2026, 21:45" */
  function dateTimeShort(date) { const p = wibParts(date); return dateShort(date) + ', ' + pad(p.h) + ':' + pad(p.min); }
  /** "2026-12" (kunci bulan WIB) */
  function monthKey(date) { const p = wibParts(date); return p.y + '-' + pad(p.m); }
  /** "2026-12" -> "Des 2026" / "Desember 2026" */
  function monthLabel(key, long) {
    const [y, m] = key.split('-').map(Number);
    return (long ? MONTHS[m - 1] : MONTHS_SHORT[m - 1]) + ' ' + y;
  }
  /** Geser kunci bulan sebanyak delta bulan. */
  function shiftMonth(key, delta) {
    const [y, m] = key.split('-').map(Number);
    const idx = y * 12 + (m - 1) + delta;
    return Math.floor(idx / 12) + '-' + pad((idx % 12) + 1);
  }
  /** Tanggal ISO "2026-12-20" -> "20 Desember 2026" (tanpa geser zona). */
  function isoDateLong(iso) {
    const [y, m, d] = String(iso).split('-').map(Number);
    if (!y || !m || !d) return String(iso);
    return d + ' ' + MONTHS[m - 1] + ' ' + y;
  }
  /** Kode tanggal "20261218" untuk ID transaksi. */
  function dateCode(date) { const p = wibParts(date); return p.y + pad(p.m) + pad(p.d); }

  const digitsOnly = (s) => String(s || '').replace(/\D+/g, '');
  const alnumUpper = (s) => String(s || '').replace(/[^a-z0-9]/gi, '').toUpperCase();

  /** Jeda acak 800–1500 ms untuk mensimulasikan panggilan API. */
  function fakeLatency(min = 800, max = 1500) {
    const ms = Math.floor(min + Math.random() * (max - min));
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function debounce(fn, wait = 200) {
    let t;
    return function (...args) { clearTimeout(t); t = setTimeout(() => fn.apply(this, args), wait); };
  }

  /** Validasi nomor HP: 10–13 digit, diawali 08. */
  function validatePhone(raw) {
    const v = digitsOnly(raw);
    if (!v) return { ok: false, value: v, error: 'Nomor handphone wajib diisi.' };
    if (!v.startsWith('08')) return { ok: false, value: v, error: 'Nomor handphone harus diawali 08.' };
    if (v.length < 10) return { ok: false, value: v, error: 'Nomor handphone minimal 10 digit (' + v.length + '/10).' };
    if (v.length > 13) return { ok: false, value: v, error: 'Nomor handphone maksimal 13 digit.' };
    return { ok: true, value: v, error: '' };
  }

  /** Cari operator dari 4 digit awal nomor menggunakan mapping data.js. */
  function detectProvider(raw) {
    const v = digitsOnly(raw);
    if (v.length < 4) return null;
    const prefix = v.slice(0, 4);
    return FP.data.PROVIDERS.find((p) => p.prefixes.includes(prefix)) || null;
  }

  /** Jumlahkan item + admin (selalu dihitung ulang, tidak percaya nilai tersimpan). */
  function sumTotal(items, admin) {
    const sub = (items || []).reduce((acc, it) => acc + Math.round(Number(it.amount) || 0), 0);
    return { subtotal: sub, admin: Math.round(Number(admin) || 0), total: sub + Math.round(Number(admin) || 0) };
  }

  /** Ambil query string dari hash: "#/tagihan?x=1" */
  function parseQuery(qs) {
    const out = {};
    (qs || '').split('&').filter(Boolean).forEach((pair) => {
      const [k, v] = pair.split('=');
      out[decodeURIComponent(k)] = decodeURIComponent(v || '');
    });
    return out;
  }

  /** Persentase dengan maksimal 1 desimal: 37.5 */
  const percent = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);

  /** Format persen Indonesia: 62.5 -> "62,5%" */
  const percentText = (a, b) => String(percent(a, b)).replace('.', ',') + '%';

  /* ---------------- Library pihak ketiga (CDN → salinan lokal) ---------------- */
  const scriptLoads = {};
  /** Muat script klasik secara dinamis (sekali per URL). */
  function loadScript(src) {
    if (scriptLoads[src]) return scriptLoads[src];
    scriptLoads[src] = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => resolve(true);
      s.onerror = () => { delete scriptLoads[src]; reject(new Error('Gagal memuat ' + src)); };
      document.head.appendChild(s);
    });
    return scriptLoads[src];
  }

  /**
   * Pastikan library global tersedia. index.html memuat versi CDN; bila CDN
   * gagal (offline/diblokir), salinan lokal di assets/vendor dimuat.
   * @param {() => boolean} test   cek keberadaan library
   * @param {string} localSrc      path salinan lokal
   * @returns {Promise<boolean>}   true bila library siap dipakai
   */
  async function ensureLib(test, localSrc, timeout = 5000) {
    if (test()) return true;
    try {
      await Promise.race([loadScript(localSrc), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), timeout))]);
    } catch (e) { /* ditangani oleh pemanggil (fallback) */ }
    return !!test();
  }

  /** Salin teks ke clipboard; fallback execCommand untuk file:// / browser lama. */
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) { /* lanjut ke fallback */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  /** Durasi (ms) -> "04:58" atau "23:59:41" bila ≥ 1 jam. */
  function formatDuration(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (h ? pad(h) + ':' : '') + pad(m) + ':' + pad(sec);
  }

  return {
    escapeHtml, rupiah, dateLong, dateShort, timeWib, dateTimeShort, monthKey, monthLabel, shiftMonth,
    isoDateLong, dateCode, digitsOnly, alnumUpper, fakeLatency, debounce, validatePhone, detectProvider,
    sumTotal, parseQuery, percent, percentText, loadScript, ensureLib, copyText, formatDuration,
    MONTHS, MONTHS_SHORT, pad
  };
})();
