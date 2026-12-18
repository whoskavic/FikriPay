/* =========================================================================
 * FikriPay — storage.js
 * Lapisan localStorage yang aman: fallback ke memori bila localStorage
 * tidak tersedia, dan pemulihan bila data rusak (JSON tidak valid).
 * ========================================================================= */
window.FP = window.FP || {};

FP.storage = (function () {
  'use strict';

  const KEYS = {
    theme: 'fp_theme',
    transactions: 'fp_transactions',
    seeded: 'fp_seeded',
    paid: 'fp_paid_status',
    checkout: 'fp_checkout',
    balanceHidden: 'fp_balance_hidden',
    txSeq: 'fp_tx_seq',          // nomor urut ID transaksi
    codeSeq: 'fp_code_seq'       // nomor urut kode VA/kasir/QRIS (menjamin unik)
  };

  const memory = {};          // fallback bila localStorage diblokir
  const problems = [];        // pesan masalah untuk ditampilkan sebagai toast saat start
  let available = true;

  try {
    const probe = '__fp_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
  } catch (e) {
    available = false;
    problems.push('Penyimpanan browser (localStorage) tidak tersedia. Data hanya tersimpan sementara sampai halaman ditutup.');
  }

  function rawGet(key) {
    if (!available) return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : null;
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function rawSet(key, value) {
    if (!available) { memory[key] = String(value); return true; }
    try { window.localStorage.setItem(key, String(value)); return true; }
    catch (e) {
      problems.push('Gagal menyimpan data (kuota penyimpanan penuh atau diblokir).');
      memory[key] = String(value);
      return false;
    }
  }
  /** Tulis tanpa fallback memori: false bila localStorage menolak (dipakai untuk commit transaksi). */
  function rawSetStrict(key, value) {
    if (!available) { memory[key] = String(value); return true; }
    try { window.localStorage.setItem(key, String(value)); return true; }
    catch (e) { return false; }
  }
  function remove(key) {
    delete memory[key];
    if (available) { try { window.localStorage.removeItem(key); } catch (e) { /* abaikan */ } }
  }

  /** Baca JSON; bila rusak, reset ke fallback dan catat pesan. */
  function getJSON(key, fallback) {
    const raw = rawGet(key);
    if (raw == null) return fallback;
    try { return JSON.parse(raw); }
    catch (e) {
      problems.push('Data tersimpan "' + key + '" rusak dan telah diatur ulang.');
      remove(key);
      return fallback;
    }
  }
  const setJSON = (key, value) => rawSet(key, JSON.stringify(value));

  /* ---------------- Tema ---------------- */
  const getTheme = () => (rawGet(KEYS.theme) === 'dark' ? 'dark' : 'light');
  const setTheme = (t) => rawSet(KEYS.theme, t === 'dark' ? 'dark' : 'light');

  /* ---------------- Transaksi ---------------- */
  function isValidTx(tx) {
    return tx && typeof tx.id === 'string' && typeof tx.createdAt === 'string' && Array.isArray(tx.items) &&
      !isNaN(new Date(tx.createdAt).getTime()) && FP.data.CATEGORIES[tx.category];
  }

  /** Tanam data riwayat contoh sekali saja (tidak diulang setelah riwayat dihapus). */
  function ensureSeed() {
    if (rawGet(KEYS.seeded) === '1') return;
    const existing = getJSON(KEYS.transactions, []);
    if (!Array.isArray(existing) || existing.length === 0) {
      setJSON(KEYS.transactions, FP.data.SEED_TRANSACTIONS);
    }
    rawSet(KEYS.seeded, '1');
  }

  /** Semua transaksi valid, terbaru lebih dulu; total selalu dihitung ulang. */
  function getTransactions() {
    let list = getJSON(KEYS.transactions, []);
    if (!Array.isArray(list)) {
      problems.push('Format riwayat transaksi tidak valid dan telah diatur ulang.');
      list = [];
      setJSON(KEYS.transactions, list);
    }
    const valid = list.filter(isValidTx);
    if (valid.length !== list.length) {
      problems.push((list.length - valid.length) + ' entri riwayat rusak diabaikan.');
      setJSON(KEYS.transactions, valid);
    }
    return valid
      .map((tx) => Object.assign({}, tx, FP.utils.sumTotal(tx.items, tx.admin)))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  const getTransaction = (id) => getTransactions().find((t) => t.id === id) || null;

  function addTransaction(tx) {
    const list = getJSON(KEYS.transactions, []);
    const arr = Array.isArray(list) ? list : [];
    if (arr.some((t) => t.id === tx.id)) return false;    // idempoten
    arr.push(tx);
    return setJSON(KEYS.transactions, arr);
  }

  /** Hapus histori saja — status lunas tagihan TIDAK dibuka kembali. */
  const clearTransactions = () => setJSON(KEYS.transactions, []);

  /* ---------------- Status lunas (override atas data.js) ---------------- */
  const getPaidMap = () => {
    const m = getJSON(KEYS.paid, {});
    return m && typeof m === 'object' && !Array.isArray(m) ? m : {};
  };

  /**
   * Simpan transaksi berhasil + tandai tagihan lunas sebagai SATU unit.
   * Urutan: tulis riwayat → tulis status lunas. Bila langkah kedua gagal,
   * riwayat dikembalikan (rollback) sehingga tidak ada keadaan setengah jadi.
   * Idempoten: ID transaksi yang sudah ada tidak ditulis ulang.
   * @returns {{ok:boolean, duplicate?:boolean, error?:string}}
   */
  function commitTransaction(tx, paidKeys) {
    const before = rawGet(KEYS.transactions);
    const list = getJSON(KEYS.transactions, []);
    const arr = Array.isArray(list) ? list : [];
    if (arr.some((t) => t.id === tx.id)) return { ok: true, duplicate: true };

    const paid = getPaidMap();
    (paidKeys || []).forEach((k) => { paid[k] = tx.id; });

    const failMsg = 'Gagal menyimpan transaksi ke penyimpanan browser (kuota penuh atau diblokir). Tidak ada tagihan yang ditandai lunas — silakan coba lagi.';
    if (!rawSetStrict(KEYS.transactions, JSON.stringify(arr.concat([tx])))) return { ok: false, error: failMsg };
    if (!rawSetStrict(KEYS.paid, JSON.stringify(paid))) {
      if (before == null) remove(KEYS.transactions); else rawSetStrict(KEYS.transactions, before);
      return { ok: false, error: failMsg };
    }
    return { ok: true };
  }

  /* ---------------- Nomor urut (ID transaksi & kode pembayaran) ---------------- */
  function nextSeq(key) {
    const n = (parseInt(rawGet(key), 10) || 0) + 1;
    rawSet(key, String(n));
    return n;
  }
  /** ID transaksi unik: FKP-YYYYMMDD-0001 (tanggal WIB). */
  function nextTxId(date) {
    const base = 'FKP-' + FP.utils.dateCode(date || new Date()) + '-';
    const list = getJSON(KEYS.transactions, []);
    const used = new Set((Array.isArray(list) ? list : []).map((t) => t && t.id));
    let id;
    do { id = base + FP.utils.pad(nextSeq(KEYS.txSeq), 4); } while (used.has(id));
    return id;
  }
  const nextCodeSeq = () => nextSeq(KEYS.codeSeq);
  function markPaid(keys) {
    const m = getPaidMap();
    keys.forEach((k) => { m[k] = true; });
    setJSON(KEYS.paid, m);
  }
  const billKey = (cat, id) => 'bill:' + cat + ':' + id;
  const sppKey = (nim, no) => 'spp:' + nim + ':' + no;
  const codeKey = (code) => 'code:' + code;

  function isBillPaid(cat, id) {
    const bill = FP.data.BILLS[cat] && FP.data.BILLS[cat][id];
    return !!(bill && (bill.status === 'paid' || getPaidMap()[billKey(cat, id)]));
  }
  function isInstallmentPaid(nim, no) {
    const st = FP.data.STUDENTS[nim];
    const inst = st && st.installments.find((i) => i.no === no);
    return !!(inst && (inst.status === 'paid' || getPaidMap()[sppKey(nim, no)]));
  }
  function isCodePaid(code) {
    const c = FP.data.BILL_CODES[code];
    return !!(c && (c.status === 'paid' || getPaidMap()[codeKey(code)]));
  }

  /* ---------------- Checkout aktif ---------------- */
  const getCheckout = () => getJSON(KEYS.checkout, null);
  const setCheckout = (c) => setJSON(KEYS.checkout, c);
  const clearCheckout = () => remove(KEYS.checkout);

  /* ---------------- Preferensi saldo ---------------- */
  const isBalanceHidden = () => rawGet(KEYS.balanceHidden) === '1';
  const setBalanceHidden = (v) => rawSet(KEYS.balanceHidden, v ? '1' : '0');

  /** Reset seluruh data demo ke kondisi awal (tema tetap). */
  function resetDemo() {
    [KEYS.transactions, KEYS.seeded, KEYS.paid, KEYS.checkout, KEYS.balanceHidden, KEYS.txSeq, KEYS.codeSeq].forEach(remove);
    ensureSeed();
  }

  /** Ambil lalu kosongkan daftar masalah (untuk toast). */
  const takeProblems = () => problems.splice(0, problems.length);

  return {
    KEYS, isAvailable: () => available, getTheme, setTheme,
    ensureSeed, getTransactions, getTransaction, addTransaction, clearTransactions, commitTransaction,
    nextTxId, nextCodeSeq,
    markPaid, billKey, sppKey, codeKey, isBillPaid, isInstallmentPaid, isCodePaid,
    getCheckout, setCheckout, clearCheckout, isBalanceHidden, setBalanceHidden, resetDemo, takeProblems
  };
})();
