/* =========================================================================
 * FikriPay — payment.js
 * Mesin pembayaran simulasi (Tahap 2):
 *  - Sesi pembayaran per checkout: nomor VA unik per bank, kode kasir unik,
 *    payload QRIS simulasi, ID transaksi yang dipesan di awal (idempotensi).
 *  - Batas waktu berbasis waktu berakhir (expiresAt) yang disimpan, sehingga
 *    countdown tetap akurat setelah refresh. QRIS 5 menit; VA & kasir 24 jam.
 *  - Konfirmasi: kunci in-flight (anti klik ganda), latensi 800–1500 ms,
 *    validasi ulang checkout + status tagihan, lalu commit atomik
 *    (riwayat + status lunas) melalui FP.storage.commitTransaction.
 * Semua nomor/kode adalah SIMULASI dan tidak dapat dipakai membayar.
 * ========================================================================= */
window.FP = window.FP || {};

FP.payment = (function () {
  'use strict';
  const D = FP.data, S = FP.storage, U = FP.utils;

  const MINUTE = 60 * 1000;
  const DURATION = { va: 24 * 60 * MINUTE, qris: 5 * MINUTE, teller: 24 * 60 * MINUTE };
  const SAFE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // tanpa karakter ambigu (0/O, 1/I/L)

  /** Karakter acak kriptografis. */
  function rand(n, chars = '0123456789') {
    const a = new Uint32Array(n);
    window.crypto.getRandomValues(a);
    return Array.from(a, (x) => chars[x % chars.length]).join('');
  }

  /** Semua kode yang pernah diterbitkan (riwayat + checkout aktif). */
  function issuedCodes() {
    const set = new Set(S.getTransactions().map((t) => t.paymentCode).filter(Boolean));
    const co = S.getCheckout();
    if (co && co.payment && co.payment.code) set.add(co.payment.code);
    return set;
  }

  /**
   * Buat kode unik. Nomor urut tersimpan menjamin keunikan, bagian acak
   * mencegah kode mudah ditebak.
   *  VA     : prefix bank (5) + urut (5) + acak (6)  = 16 digit
   *  Kasir  : FPK + urut (4) + acak (5)              = 12 karakter
   *  QRIS   : QRS + urut (4) + acak (8)              = referensi QR
   */
  function makeCode(method, bankCode) {
    const used = issuedCodes();
    for (let i = 0; i < 50; i++) {
      const seq = S.nextCodeSeq();
      let code;
      if (method === 'va') {
        const bank = D.BANKS.find((b) => b.code === bankCode);
        code = (bank ? bank.prefix : '99999') + U.pad(seq % 100000, 5) + rand(6);
      } else if (method === 'teller') {
        code = 'FPK' + U.pad(seq % 10000, 4) + rand(5, SAFE);
      } else {
        code = 'QRS' + U.pad(seq % 10000, 4) + rand(8, SAFE);
      }
      if (!used.has(code)) return code;
    }
    throw new Error('Gagal membuat kode unik');
  }

  /** Tampilan kode: VA dikelompokkan 4 digit, kasir FPK-0001-ABCDE. */
  function formatCode(method, code) {
    if (method === 'va') return code.replace(/(\d{4})(?=\d)/g, '$1 ');
    if (method === 'teller') return code.slice(0, 3) + '-' + code.slice(3, 7) + '-' + code.slice(7);
    return code;
  }

  /** Sesi tersimpan valid? (mencegah manipulasi yang memperpanjang waktu). */
  function sessionValid(p, saved) {
    return p && typeof p === 'object' && p.method === saved.method && (p.bank || null) === (saved.bank || null) &&
      typeof p.code === 'string' && typeof p.txId === 'string' &&
      Number.isFinite(p.issuedAt) && Number.isFinite(p.expiresAt) &&
      p.expiresAt - p.issuedAt <= DURATION[p.method] && p.issuedAt <= Date.now() + MINUTE;
  }

  /** Buat sesi pembayaran baru untuk checkout tersimpan. */
  function newSession(saved, co) {
    const now = Date.now();
    const p = {
      txId: S.nextTxId(new Date(now)),
      method: saved.method,
      bank: saved.method === 'va' ? saved.bank : null,
      code: makeCode(saved.method, saved.bank),
      issuedAt: now,
      expiresAt: now + DURATION[saved.method]
    };
    if (p.method === 'qris') {
      // Payload sengaja BUKAN format EMV QRIS asli agar tidak dapat dibayar sungguhan.
      p.qrPayload = ['SIMULASI-QRIS-FIKRIPAY', p.txId, p.code, 'IDR' + co.total].join('|');
    }
    return p;
  }

  /** Transaksi yang sudah tercatat untuk sesi checkout aktif (bila ada). */
  function completedTx() {
    const saved = S.getCheckout();
    return saved && saved.payment && saved.payment.txId ? S.getTransaction(saved.payment.txId) : null;
  }

  /**
   * Ambil (atau buat) sesi pembayaran untuk checkout aktif.
   * @param {{renew?:boolean}} opts renew = paksa kode/QR baru (setelah kedaluwarsa)
   * @returns {{ok:true, checkout:object, session:object}|{ok:false, error:string}}
   */
  function ensureSession(opts = {}) {
    const cur = FP.checkout.current();
    if (!cur.ok) return cur;
    const saved = S.getCheckout();
    if (!saved.method || (saved.method === 'va' && !saved.bank)) return { ok: false, error: 'method' };
    if (opts.renew || !sessionValid(saved.payment, saved)) {
      saved.payment = newSession(saved, cur.value);
      S.setCheckout(saved);
    }
    return { ok: true, checkout: Object.assign({}, cur.value, { payment: saved.payment }), session: saved.payment };
  }

  const remaining = (p, now = Date.now()) => Math.max(0, p.expiresAt - now);
  const isExpired = (p, now = Date.now()) => remaining(p, now) <= 0;

  /** Kunci status lunas yang harus diperbarui setelah transaksi berhasil. */
  function paidKeysFor(ref) {
    switch (ref.type) {
      case 'bill': return [S.billKey(ref.category, ref.id)];
      case 'spp': return ref.installments.map((n) => S.sppKey(ref.nim, n));
      case 'spp-code': return [S.codeKey(ref.code)];
      default: return [];   // pulsa & paket data tidak memiliki status lunas
    }
  }

  /** Judul riwayat yang informatif. */
  function txTitle(co) {
    if (co.category === 'pulsa') return co.title + ' ' + U.rupiah(co.items[0].amount);
    if (co.category === 'data') return co.title + ' — ' + co.items[0].label;
    return co.title;
  }

  /**
   * Validasi (dan bila commit=true, simpan) pembayaran untuk checkout id.
   * startedAt = saat pengguna menekan tombol; batas waktu dicek terhadapnya.
   */
  function settle(checkoutId, startedAt, commit) {
    const saved = S.getCheckout();
    if (!saved || saved.id !== checkoutId || !saved.payment) {
      return { ok: false, code: 'invalid', error: 'Checkout ini sudah tidak berlaku. Silakan ulangi dari halaman layanan.' };
    }
    const p = saved.payment;
    const existing = S.getTransaction(p.txId);
    if (existing) {                         // sudah pernah berhasil → idempoten
      if (commit) S.clearCheckout();
      return { ok: true, tx: existing, duplicate: true };
    }
    if (!sessionValid(p, saved)) return { ok: false, code: 'invalid', error: 'Sesi pembayaran tidak valid. Silakan pilih metode kembali.' };
    if (p.expiresAt <= startedAt) return { ok: false, code: 'expired', error: 'Waktu pembayaran telah habis. Buat kode baru untuk melanjutkan.' };

    const cur = FP.checkout.current();      // cek ulang tagihan/cicilan (mis. sudah lunas di tab lain)
    if (!cur.ok) return { ok: false, code: 'invalid', error: cur.error === 'none' ? 'Checkout tidak ditemukan.' : cur.error };
    if (!commit) return { ok: true };

    const co = cur.value;
    const tx = {
      id: p.txId,
      createdAt: new Date().toISOString(),
      category: co.category,
      title: txTitle(co),
      method: p.method,
      bank: p.bank || undefined,
      status: 'success',
      admin: co.admin,
      items: co.items.map((i) => ({ label: i.label, amount: i.amount })),
      details: co.details.filter((d) => d.label !== 'Layanan'),
      ref: co.ref,
      paymentCode: p.code,
      checkoutId: co.id
    };
    const res = S.commitTransaction(tx, paidKeysFor(co.ref));
    if (!res.ok) return { ok: false, code: 'storage', error: res.error };
    S.clearCheckout();
    return { ok: true, tx: S.getTransaction(tx.id), duplicate: !!res.duplicate };
  }

  const inflight = {};
  /**
   * Proses "Simulasikan Pembayaran Berhasil". Panggilan berulang untuk
   * checkout yang sama selama proses berjalan mengembalikan Promise yang sama
   * (anti klik ganda / transaksi ganda).
   */
  function process(checkoutId) {
    if (inflight[checkoutId]) return inflight[checkoutId];
    const startedAt = Date.now();
    const pre = settle(checkoutId, startedAt, false);
    if (!pre.ok || pre.tx) return Promise.resolve(pre.tx ? settle(checkoutId, startedAt, true) : pre);
    inflight[checkoutId] = U.fakeLatency(800, 1500)
      .then(() => settle(checkoutId, startedAt, true))
      .catch(() => ({ ok: false, code: 'error', error: 'Terjadi kesalahan saat memproses pembayaran.' }))
      .finally(() => { delete inflight[checkoutId]; });
    return inflight[checkoutId];
  }
  const isProcessing = (checkoutId) => !!inflight[checkoutId];

  return { DURATION, ensureSession, completedTx, remaining, isExpired, formatCode, process, isProcessing, paidKeysFor };
})();
