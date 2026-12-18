/* =========================================================================
 * FikriPay — views/help.js
 * Bantuan & FAQ, daftar data uji (dibangkitkan dari data.js), Syarat &
 * Ketentuan, dan Kebijakan Privasi (tautan footer tidak ada yang mati).
 * ========================================================================= */
FP.views = FP.views || {};

FP.views.help = (function () {
  'use strict';
  const D = FP.data, U = FP.utils, UI = FP.ui, S = FP.storage;
  const esc = U.escapeHtml, icon = UI.icon;

  function billRows() {
    const rows = [];
    Object.keys(D.BILLS).forEach((cat) => Object.keys(D.BILLS[cat]).forEach((id) => {
      const b = D.BILLS[cat][id];
      const t = U.sumTotal([{ amount: b.amount }, { amount: b.penalty }], D.ADMIN_FEE.bill);
      rows.push('<tr><td>' + esc(D.BILL_CATEGORIES[cat].label) + '</td><td><code>' + esc(id) + '</code></td><td>' + esc(b.name) + '</td>' +
        '<td class="num">' + U.rupiah(b.amount) + '</td><td class="num">' + U.rupiah(b.penalty) + '</td><td class="num">' + U.rupiah(t.total) + '</td>' +
        '<td>' + UI.badge(S.isBillPaid(cat, id) ? 'paid' : 'unpaid') + '</td></tr>');
    }));
    return rows.join('');
  }

  function render(main, params) {
    const students = Object.keys(D.STUDENTS).map((nim) => {
      const s = D.STUDENTS[nim];
      const paid = s.installments.filter((i) => S.isInstallmentPaid(nim, i.no)).length;
      return '<tr><td><code>' + nim + '</code></td><td>' + esc(s.name) + '</td><td>' + esc(s.program) + '</td><td class="num">' + U.rupiah(s.installments[0].amount) + '</td><td>' + paid + ' dari 8 lunas</td></tr>';
    }).join('');
    const codes = Object.keys(D.BILL_CODES).map((c) => {
      const b = D.BILL_CODES[c];
      return '<tr><td><code>' + c + '</code></td><td>' + esc(b.type) + '</td><td>' + esc(b.semester) + '</td><td class="num">' + U.rupiah(b.amount) + '</td><td>' + UI.badge(S.isCodePaid(c) ? 'paid' : 'unpaid') + '</td></tr>';
    }).join('');
    const providers = D.PROVIDERS.map((p) => '<tr><td>' + esc(p.name) + '</td><td>' + p.prefixes.join(', ') + '</td><td><code>' + p.prefixes[1] + '34567890</code></td></tr>').join('');

    main.innerHTML = '<div class="view">' +
      UI.pageHead({ crumbs: [{ label: 'Beranda', href: '#/beranda' }, { label: 'Bantuan' }], title: 'Bantuan & Informasi', desc: 'Panduan penggunaan, data uji, serta ketentuan aplikasi simulasi FikriPay.' }) +
      '<div class="notice">' + icon('school') + '<div><strong>Proyek akademik</strong>FikriPay adalah aplikasi simulasi UAS Pemrograman Web — M. Fikri Avishena Parinduri (231011401029), kelas 07TPLE016, Teknik Informatika, Universitas Pamulang. Tidak ada uang sungguhan, rekening, atau tagihan asli yang diproses.</div></div>' +

      '<section class="card" id="faq" aria-labelledby="faq-title"><h2 class="card-title" id="faq-title" style="margin-bottom:16px">' + icon('help') + 'Pertanyaan Umum</h2><div class="faq">' +
        faq('Bagaimana cara membayar tagihan?', 'Pilih menu Bayar Tagihan → pilih kategori (PLN, PDAM, Internet, Seminar) → masukkan nomor pelanggan → Cek Tagihan → Lanjutkan Pembayaran → pilih metode di halaman Checkout.') +
        faq('Bagaimana membayar beberapa cicilan SPP sekaligus?', 'Buka Biaya Kuliah, masukkan NIM 12 digit, lalu centang cicilan yang belum lunas. Biaya admin Rp2.500 hanya dikenakan sekali per transaksi.') +
        faq('Kenapa operator saya tidak cocok?', 'Operator ditentukan dari 4 digit awal nomor. Jika Anda memilih operator berbeda dengan nomor yang dimasukkan, FikriPay menampilkan peringatan dan tombol untuk memakai operator yang terdeteksi.') +
        faq('Apakah saldo FikriPay berkurang setelah membayar?', 'Tidak. Saldo Rp5.250.000 di beranda hanya informasi saldo simulasi, bukan metode pembayaran. Pembayaran disimulasikan melalui Virtual Account, QRIS, atau Teller/Kasir.') +
        faq('Berapa lama batas waktu pembayaran?', 'QRIS berlaku 5 menit, sedangkan nomor Virtual Account dan kode kasir berlaku 24 jam. Waktu dihitung dari batas akhir yang tersimpan, sehingga tetap akurat setelah halaman di-refresh. Jika kedaluwarsa, klik Buat Kode Baru atau ganti metode.') +
        faq('Bagaimana menyimpan struk sebagai PDF?', 'Buka struk (setelah bayar atau dari Riwayat) lalu klik Unduh PDF. Jika pustaka PDF gagal dimuat, gunakan Cetak Struk dan pilih tujuan printer "Simpan sebagai PDF" — hanya area struk yang dicetak.') +
        faq('Bagaimana mengembalikan data demo?', 'Klik avatar FP di kanan atas → Reset Data Demo. Riwayat contoh dan status tagihan kembali ke kondisi awal.') +
      '</div></section>' +

      '<section class="card" id="data-uji" aria-labelledby="du-title"><h2 class="card-title" id="du-title" style="margin-bottom:16px">' + icon('dataset') + 'Data Uji (Dummy)</h2>' +
        '<div class="stack">' +
        '<div><h3 class="label" style="margin-bottom:8px">Tagihan PLN / PDAM / Internet / Seminar (admin Rp2.500)</h3><div class="table-wrap"><table class="table demo-table"><thead><tr><th>Kategori</th><th>ID / Kode</th><th>Nama</th><th class="num">Tagihan</th><th class="num">Denda</th><th class="num">Total</th><th>Status</th></tr></thead><tbody>' + billRows() + '</tbody></table></div></div>' +
        '<div><h3 class="label" style="margin-bottom:8px">NIM Biaya Kuliah (8 cicilan, admin Rp2.500 sekali)</h3><div class="table-wrap"><table class="table demo-table"><thead><tr><th>NIM</th><th>Nama</th><th>Program Studi</th><th class="num">Per Cicilan</th><th>Status</th></tr></thead><tbody>' + students + '</tbody></table></div></div>' +
        '<div><h3 class="label" style="margin-bottom:8px">Kode Tagihan Kuliah (15 digit)</h3><div class="table-wrap"><table class="table demo-table"><thead><tr><th>Kode</th><th>Jenis</th><th>Semester</th><th class="num">Nominal</th><th>Status</th></tr></thead><tbody>' + codes + '</tbody></table></div></div>' +
        '<div><h3 class="label" style="margin-bottom:8px">Prefix Operator (admin pulsa/data Rp1.500)</h3><div class="table-wrap"><table class="table demo-table"><thead><tr><th>Operator</th><th>Prefix</th><th>Contoh Nomor</th></tr></thead><tbody>' + providers + '</tbody></table></div></div>' +
        '</div></section>' +

      '<section class="card doc-section" id="syarat" aria-labelledby="sk-title"><h2 id="sk-title">Syarat &amp; Ketentuan</h2><ol>' +
        '<li>FikriPay adalah aplikasi simulasi untuk keperluan akademik dan tidak memproses transaksi keuangan nyata.</li>' +
        '<li>Semua nomor pelanggan, NIM, nomor VA, kode QRIS, kode kasir, dan nominal adalah data contoh.</li>' +
        '<li>Struk yang dihasilkan bukan bukti pembayaran yang sah.</li>' +
        '<li>Tagihan berstatus lunas tidak dapat dibayar kembali.</li></ol></section>' +

      '<section class="card doc-section" id="privasi" aria-labelledby="kp-title"><h2 id="kp-title">Kebijakan Privasi</h2><ul>' +
        '<li>Seluruh data disimpan hanya di browser Anda (localStorage) dan tidak dikirim ke server mana pun.</li>' +
        '<li>Data yang disimpan: riwayat transaksi simulasi, status lunas hasil simulasi, checkout aktif, dan preferensi tema.</li>' +
        '<li>Anda dapat menghapus data kapan saja melalui Hapus Riwayat atau Reset Data Demo.</li></ul></section>' +
    '</div>';

    const target = { syarat: 'syarat', privasi: 'privasi', data: 'data-uji', faq: 'faq' }[params[0]];
    if (target) setTimeout(() => { const el = main.querySelector('#' + target); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30);
    return null;
  }

  const faq = (q, a) => '<details><summary>' + esc(q) + '</summary><div><p>' + esc(a) + '</p></div></details>';

  return { nav: 'bantuan', title: 'Bantuan', render };
})();
