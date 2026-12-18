/* =========================================================================
 * FikriPay — checkout-state.js
 * Satu objek checkout tervalidasi untuk SEMUA kategori.
 * Nominal tidak pernah diambil dari form/DOM: selalu dibangun ulang dari
 * data.js + status lunas tersimpan berdasarkan "ref" (referensi transaksi).
 * ========================================================================= */
window.FP = window.FP || {};

FP.checkout = (function () {
  'use strict';
  const D = FP.data, S = FP.storage, U = FP.utils;

  /**
   * Bangun detail checkout dari referensi.
   * @param {object} ref  {type:'bill'|'spp'|'spp-code'|'pulsa'|'data', ...}
   * @returns {{ok:true, value:object}|{ok:false, error:string}}
   */
  function build(ref) {
    if (!ref || typeof ref !== 'object') return { ok: false, error: 'Data transaksi tidak lengkap.' };

    switch (ref.type) {
      case 'bill': {
        const cat = D.BILL_CATEGORIES[ref.category];
        const bill = cat && D.BILLS[ref.category][ref.id];
        if (!bill) return { ok: false, error: 'Tagihan tidak ditemukan.' };
        if (S.isBillPaid(ref.category, ref.id)) return { ok: false, error: 'Tagihan ini sudah lunas dan tidak dapat dibayar lagi.' };
        const isSeminar = ref.category === 'seminar';
        const items = [{ label: cat.amountLabel, amount: bill.amount }];
        if (bill.penalty > 0) items.push({ label: 'Denda', amount: bill.penalty });
        return ok({
          category: ref.category,
          title: isSeminar ? 'Seminar — ' + bill.extra : cat.label,
          origin: { route: '#/tagihan/' + ref.category, nav: 'tagihan', label: 'Bayar Tagihan' },
          details: [
            { label: 'Layanan', value: cat.label },
            { label: isSeminar ? 'Nama Peserta' : 'Nama Pelanggan', value: bill.name },
            { label: isSeminar ? 'Kode Registrasi' : 'ID Pelanggan', value: ref.id },
            { label: isSeminar ? 'Acara' : cat.extraLabel, value: bill.extra },
            { label: isSeminar ? 'Tanggal Acara' : 'Periode', value: bill.period },
            { label: 'Jatuh Tempo', value: U.isoDateLong(bill.dueDate) }
          ],
          items, admin: D.ADMIN_FEE.bill, ref: { type: 'bill', category: ref.category, id: ref.id }
        });
      }

      case 'spp': {
        const st = D.STUDENTS[ref.nim];
        if (!st) return { ok: false, error: 'NIM tidak terdaftar.' };
        const nos = Array.from(new Set((ref.installments || []).map(Number))).sort((a, b) => a - b);
        if (!nos.length) return { ok: false, error: 'Pilih minimal satu cicilan.' };
        const chosen = nos.map((n) => st.installments.find((i) => i.no === n));
        if (chosen.some((i) => !i)) return { ok: false, error: 'Cicilan yang dipilih tidak valid.' };
        if (nos.some((n) => S.isInstallmentPaid(ref.nim, n))) return { ok: false, error: 'Salah satu cicilan yang dipilih sudah lunas.' };
        return ok({
          category: 'spp',
          title: 'Biaya Kuliah — Cicilan ke-' + nos.join(', '),
          origin: { route: '#/kuliah', nav: 'kuliah', label: 'Biaya Kuliah' },
          details: [
            { label: 'Layanan', value: 'Biaya Kuliah (SPP)' },
            { label: 'Nama Mahasiswa', value: st.name },
            { label: 'NIM', value: ref.nim },
            { label: 'Program Studi', value: st.program },
            { label: 'Semester', value: st.semester },
            { label: 'Cicilan', value: nos.map((n) => 'ke-' + n).join(', ') }
          ],
          items: chosen.map((i) => ({ label: i.desc, amount: i.amount })),
          admin: D.ADMIN_FEE.spp, ref: { type: 'spp', nim: ref.nim, installments: nos }
        });
      }

      case 'spp-code': {
        const c = D.BILL_CODES[ref.code];
        if (!c) return { ok: false, error: 'Kode tagihan tidak terdaftar.' };
        if (S.isCodePaid(ref.code)) return { ok: false, error: 'Tagihan ini sudah lunas.' };
        const st = D.STUDENTS[c.nim];
        return ok({
          category: 'spp-code',
          title: 'Biaya Kuliah — ' + c.type,
          origin: { route: '#/kuliah/kode', nav: 'kuliah', label: 'Biaya Kuliah' },
          details: [
            { label: 'Layanan', value: 'Biaya Kuliah (Kode Tagihan)' },
            { label: 'Kode Tagihan', value: ref.code },
            { label: 'Jenis Tagihan', value: c.type },
            { label: 'Nama Mahasiswa', value: st ? st.name : '-' },
            { label: 'NIM', value: c.nim },
            { label: 'Semester', value: c.semester },
            { label: 'Jatuh Tempo', value: U.isoDateLong(c.dueDate) }
          ],
          items: [{ label: c.type + ' (Semester ' + c.semester + ')', amount: c.amount }],
          admin: D.ADMIN_FEE.sppCode, ref: { type: 'spp-code', code: ref.code }
        });
      }

      case 'pulsa':
      case 'data': {
        const phone = U.validatePhone(ref.phone);
        if (!phone.ok) return { ok: false, error: phone.error };
        const detected = U.detectProvider(phone.value);
        if (!detected) return { ok: false, error: 'Prefix nomor tidak dikenali operator mana pun.' };
        if (ref.provider && ref.provider !== detected.key) return { ok: false, error: 'Nomor ini milik ' + detected.name + ', bukan operator yang dipilih.' };
        let item, product;
        if (ref.type === 'pulsa') {
          const n = Math.round(Number(ref.nominal));
          const C = D.PULSA_CUSTOM;
          const allowed = D.PULSA_NOMINALS.includes(n) || (n >= C.min && n <= C.max && n % C.step === 0);
          if (!allowed) return { ok: false, error: 'Nominal pulsa tidak valid.' };
          product = 'Pulsa ' + U.rupiah(n);
          item = { label: product, amount: n };
        } else {
          const pkg = (D.DATA_PACKAGES[detected.key] || []).find((p) => p.id === ref.packageId);
          if (!pkg) return { ok: false, error: 'Paket data tidak tersedia untuk operator ini.' };
          product = pkg.name + ' (' + pkg.quota + ', ' + pkg.validity + ')';
          item = { label: pkg.name, amount: pkg.price };
        }
        return ok({
          category: ref.type,
          title: (ref.type === 'pulsa' ? 'Pulsa ' : 'Paket Data ') + detected.name,
          origin: { route: ref.type === 'pulsa' ? '#/pulsa' : '#/pulsa/data', nav: 'pulsa', label: 'Pulsa & Paket Data' },
          details: [
            { label: 'Layanan', value: ref.type === 'pulsa' ? 'Pulsa' : 'Paket Data' },
            { label: 'Operator', value: detected.name },
            { label: 'Nomor Tujuan', value: phone.value },
            { label: 'Produk', value: product }
          ],
          items: [item],
          admin: ref.type === 'pulsa' ? D.ADMIN_FEE.pulsa : D.ADMIN_FEE.data,
          ref: ref.type === 'pulsa'
            ? { type: 'pulsa', phone: phone.value, provider: detected.key, nominal: item.amount }
            : { type: 'data', phone: phone.value, provider: detected.key, packageId: ref.packageId }
        });
      }

      default:
        return { ok: false, error: 'Jenis transaksi tidak dikenal.' };
    }
  }

  function ok(v) {
    const totals = U.sumTotal(v.items, v.admin);
    return { ok: true, value: Object.assign(v, totals) };
  }

  /** Buat checkout baru dari referensi; checkout lama otomatis tergantikan. */
  function create(ref) {
    const res = build(ref);
    if (!res.ok) return res;
    const now = new Date();
    const checkout = Object.assign({
      id: 'CO-' + now.getTime().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
      createdAt: now.toISOString(),
      method: null, bank: null
    }, res.value);
    S.setCheckout(checkout);
    return { ok: true, value: checkout };
  }

  /** Ambil checkout aktif dan validasi ulang terhadap data terbaru. */
  function current() {
    const saved = S.getCheckout();
    if (!saved || !saved.ref) return { ok: false, error: 'none' };
    const res = build(saved.ref);
    if (!res.ok) return { ok: false, error: res.error, stale: saved };
    // nominal selalu dari hasil build terbaru
    return { ok: true, value: Object.assign({}, saved, res.value, { method: saved.method, bank: saved.bank }) };
  }

  /**
   * Simpan pilihan metode pada checkout aktif. Bila metode/bank berubah,
   * sesi pembayaran lama (nomor VA/QR/kode kasir + timer) dibatalkan.
   */
  function setMethod(method, bank) {
    const saved = S.getCheckout();
    if (!saved || !D.METHODS[method]) return false;
    const nextBank = method === 'va' ? bank : null;
    if (saved.payment && (saved.payment.method !== method || (saved.payment.bank || null) !== nextBank)) delete saved.payment;
    saved.method = method;
    saved.bank = nextBank;
    S.setCheckout(saved);
    return true;
  }

  return { build, create, current, setMethod, clear: S.clearCheckout };
})();
