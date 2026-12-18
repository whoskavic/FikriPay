/* =========================================================================
 * FikriPay — data.js
 * Seluruh data dummy (hardcode) untuk simulasi akademik.
 * Nama, alamat, nomor pelanggan, NIM, dan nominal adalah CONTOH fiktif,
 * bukan data/rekening sungguhan.
 * ========================================================================= */
window.FP = window.FP || {};

FP.data = (function () {
  'use strict';

  /** Biaya admin per jenis layanan (Rupiah). */
  const ADMIN_FEE = { bill: 2500, spp: 2500, sppCode: 2500, pulsa: 1500, data: 1500 };

  /** Saldo simulasi — hanya informasi, BUKAN metode pembayaran. */
  const SIM_BALANCE = 5250000;

  /** Metadata kategori layanan: label, ikon Material Symbols, warna nada. */
  const CATEGORIES = {
    pln:        { label: 'Listrik PLN',   short: 'PLN',       icon: 'bolt',                tone: 'warning', group: 'tagihan' },
    pdam:       { label: 'Air PDAM',      short: 'PDAM',      icon: 'water_drop',          tone: 'primary', group: 'tagihan' },
    internet:   { label: 'Internet',      short: 'Internet',  icon: 'router',              tone: 'deep',    group: 'tagihan' },
    seminar:    { label: 'Seminar',       short: 'Seminar',   icon: 'confirmation_number', tone: 'tertiary',group: 'tagihan' },
    spp:        { label: 'Biaya Kuliah',  short: 'SPP',       icon: 'school',              tone: 'primary', group: 'kuliah' },
    'spp-code': { label: 'Biaya Kuliah',  short: 'Kode',      icon: 'school',              tone: 'primary', group: 'kuliah' },
    pulsa:      { label: 'Pulsa',         short: 'Pulsa',     icon: 'smartphone',          tone: 'success', group: 'pulsa' },
    data:       { label: 'Paket Data',    short: 'Data',      icon: 'signal_cellular_alt', tone: 'deep',    group: 'pulsa' }
  };

  /** Label metode pembayaran (dipakai checkout, riwayat, struk). */
  const METHODS = {
    va:     { label: 'Virtual Account', icon: 'account_balance', desc: 'Transfer melalui ATM atau mobile banking.' },
    qris:   { label: 'QRIS',            icon: 'qr_code_2',       desc: 'Scan QR melalui aplikasi pembayaran digital.' },
    teller: { label: 'Teller / Kasir',  icon: 'storefront',      desc: 'Bayar menggunakan kode pembayaran di kasir.' }
  };

  const BANKS = [
    { code: 'BCA',     name: 'BCA',     prefix: '39001' },
    { code: 'BNI',     name: 'BNI',     prefix: '98808' },
    { code: 'MANDIRI', name: 'Mandiri', prefix: '89508' },
    { code: 'BRI',     name: 'BRI',     prefix: '26215' }
  ];

  /* -----------------------------------------------------------------------
   * A. TAGIHAN UMUM — status: 'unpaid' | 'paid'
   * --------------------------------------------------------------------- */
  const BILL_CATEGORIES = {
    pln: {
      key: 'pln', label: 'Listrik PLN', desc: 'Tagihan listrik pascabayar', icon: 'bolt', tone: 'primary',
      idLabel: 'ID Pelanggan PLN', placeholder: 'Contoh: 123456789012', inputIcon: 'tag',
      hint: 'Masukkan 8–12 digit ID pelanggan listrik Anda.', pattern: /^\d{8,12}$/, mode: 'numeric',
      amountLabel: 'Tagihan Listrik', extraLabel: 'Tarif / Daya'
    },
    pdam: {
      key: 'pdam', label: 'Air PDAM', desc: 'Tagihan air bulanan', icon: 'water_drop', tone: 'primary',
      idLabel: 'Nomor Pelanggan PDAM', placeholder: 'Contoh: 11223344', inputIcon: 'tag',
      hint: 'Masukkan 8–12 digit nomor pelanggan PDAM.', pattern: /^\d{8,12}$/, mode: 'numeric',
      amountLabel: 'Tagihan Air', extraLabel: 'Wilayah / Golongan'
    },
    internet: {
      key: 'internet', label: 'Internet', desc: 'Tagihan internet rumah', icon: 'wifi', tone: 'tertiary',
      idLabel: 'ID Pelanggan Internet', placeholder: 'Contoh: 1122334455', inputIcon: 'tag',
      hint: 'Masukkan 8–12 digit ID pelanggan internet.', pattern: /^\d{8,12}$/, mode: 'numeric',
      amountLabel: 'Tagihan Internet', extraLabel: 'Paket Layanan'
    },
    seminar: {
      key: 'seminar', label: 'Seminar', desc: 'Pembayaran seminar dan acara', icon: 'confirmation_number', tone: 'neutral',
      idLabel: 'Nomor Referensi / Kode Registrasi', placeholder: 'Contoh: SEM2026WEB01', inputIcon: 'confirmation_number',
      hint: 'Masukkan 8–12 karakter huruf/angka kode registrasi.', pattern: /^[A-Z0-9]{8,12}$/, mode: 'alnum',
      amountLabel: 'Biaya Registrasi', extraLabel: 'Acara'
    }
  };

  const BILLS = {
    pln: {
      '123456789012': { name: 'M. Fikri Avishena Parinduri', address: 'Jl. Contoh Simulasi No. 12, Tangerang Selatan', extra: 'R1 / 1300 VA', period: 'Desember 2026', amount: 245000, penalty: 5000, dueDate: '2026-12-20', status: 'unpaid' },
      '234567890123': { name: 'Dewi Lestari (Contoh)',       address: 'Perum Dummy Blok B2 No. 5, Depok',            extra: 'R1 / 900 VA',  period: 'Desember 2026', amount: 180500, penalty: 0,     dueDate: '2026-12-20', status: 'unpaid' },
      '345678901234': { name: 'Andi Pratama (Contoh)',       address: 'Jl. Fiktif Raya No. 88, Bogor',               extra: 'R1 / 2200 VA', period: 'November 2026', amount: 412750, penalty: 10000, dueDate: '2026-11-20', status: 'unpaid' },
      '456789012345': { name: 'Rina Kartika (Contoh)',       address: 'Komplek Simulasi C-7, Tangerang',             extra: 'R1 / 1300 VA', period: 'Desember 2026', amount: 312000, penalty: 0,     dueDate: '2026-12-20', status: 'paid' },
      '567890123456': { name: 'Budi Hartono (Contoh)',       address: 'Jl. Percobaan No. 3, Jakarta Selatan',        extra: 'R2 / 3500 VA', period: 'Desember 2026', amount: 625000, penalty: 0,     dueDate: '2026-12-22', status: 'unpaid' },
      '98765432':     { name: 'Kos Mahasiswa Pamulang (Contoh)', address: 'Gg. Dummy No. 1, Pamulang',              extra: 'R1 / 450 VA',  period: 'Desember 2026', amount: 98500,  penalty: 2500,  dueDate: '2026-12-20', status: 'unpaid' }
    },
    pdam: {
      '11223344':     { name: 'M. Fikri Avishena Parinduri', address: 'Jl. Contoh Simulasi No. 12, Tangerang Selatan', extra: 'Wilayah Pamulang • Golongan 2A', period: 'Desember 2026', amount: 125000, penalty: 0,    dueDate: '2026-12-25', status: 'unpaid' },
      '5566778899':   { name: 'Siti Aminah (Contoh)',        address: 'Perum Dummy Blok F1, Serpong',                 extra: 'Wilayah Serpong • Golongan 2B',  period: 'November 2026', amount: 87500,  penalty: 3000, dueDate: '2026-11-25', status: 'unpaid' },
      '102030405060': { name: 'Hendra Wijaya (Contoh)',      address: 'Jl. Fiktif No. 21, Ciputat',                   extra: 'Wilayah Ciputat • Golongan 2A',  period: 'Desember 2026', amount: 64000,  penalty: 0,    dueDate: '2026-12-25', status: 'paid' }
    },
    internet: {
      '1122334455':   { name: 'M. Fikri Avishena Parinduri', address: 'Jl. Contoh Simulasi No. 12, Tangerang Selatan', extra: 'NusaNet Fiber 50 Mbps', period: 'Desember 2026', amount: 350000, penalty: 0,     dueDate: '2026-12-20', status: 'unpaid' },
      '556677889900': { name: 'Yoga Saputra (Contoh)',       address: 'Apartemen Simulasi Tower A, Jakarta',          extra: 'CepatNet Home 30 Mbps', period: 'November 2026', amount: 275000, penalty: 10000, dueDate: '2026-11-20', status: 'unpaid' },
      '99887766':     { name: 'Lina Marlina (Contoh)',       address: 'Jl. Dummy Indah No. 9, Bekasi',                extra: 'NusaNet Fiber 20 Mbps', period: 'Oktober 2026',  amount: 199000, penalty: 0,     dueDate: '2026-10-20', status: 'paid' }
    },
    seminar: {
      'SEM2026WEB01': { name: 'M. Fikri Avishena Parinduri', address: 'Aula Kampus Contoh, Tangerang Selatan', extra: 'Seminar Nasional Web Modern 2026', period: '9 Januari 2027', amount: 150000, penalty: 0, dueDate: '2027-01-05', status: 'unpaid' },
      'EVT26UIUX':    { name: 'Nadia Rahma (Contoh)',        address: 'Daring (Zoom Simulasi)',                extra: 'Workshop UI/UX untuk Pemula',      period: '20 Desember 2026', amount: 75000,  penalty: 0, dueDate: '2026-12-19', status: 'unpaid' },
      'SEMLUNAS01':   { name: 'Rizky Maulana (Contoh)',      address: 'Gedung Serbaguna Contoh, Jakarta',      extra: 'Tech Talk Cloud Computing',        period: '15 November 2026', amount: 100000, penalty: 0, dueDate: '2026-11-10', status: 'paid' }
    }
  };

  /* -----------------------------------------------------------------------
   * B. BIAYA KULIAH / SPP — 8 cicilan per semester
   * --------------------------------------------------------------------- */
  function makeInstallments(amount, paidCount, semesterLabel) {
    return Array.from({ length: 8 }, (_, i) => ({
      no: i + 1,
      desc: 'Cicilan SPP ke-' + (i + 1),
      longDesc: 'SPP Semester ' + semesterLabel + ' - Cicilan ke-' + (i + 1),
      amount: amount,
      status: i < paidCount ? 'paid' : 'unpaid'
    }));
  }

  const UNIVERSITIES = [{ code: 'UNPAM', name: 'Universitas Pamulang' }];

  const STUDENTS = {
    '231011401029': { name: 'M. Fikri Avishena Parinduri', program: 'Teknik Informatika', faculty: 'Fakultas Ilmu Komputer', semester: 'Ganjil 2026/2027', classCode: '07TPLE016', installments: makeInstallments(750000, 3, 'Ganjil 2026/2027') },
    '221011402015': { name: 'Siti Nurhaliza Putri (Contoh)', program: 'Sistem Informasi', faculty: 'Fakultas Ilmu Komputer', semester: 'Ganjil 2026/2027', classCode: '05SIFE003', installments: makeInstallments(850000, 5, 'Ganjil 2026/2027') },
    '241011403007': { name: 'Budi Santoso (Contoh)', program: 'Teknik Elektro', faculty: 'Fakultas Teknik', semester: 'Ganjil 2026/2027', classCode: '03TELE011', installments: makeInstallments(700000, 0, 'Ganjil 2026/2027') },
    '201011400999': { name: 'Ayu Wulandari (Contoh)', program: 'Manajemen', faculty: 'Fakultas Ekonomi dan Bisnis', semester: 'Ganjil 2026/2027', classCode: '09MNJE021', installments: makeInstallments(650000, 8, 'Ganjil 2026/2027') }
  };

  /** Pencarian tagihan spesifik berdasarkan Kode Tagihan (15 digit). */
  const BILL_CODES = {
    '986248962486438': { type: 'Tagihan UTS', semester: '20252', nim: '231011401029', amount: 350000, status: 'unpaid', dueDate: '2026-12-28', note: 'Ujian Tengah Semester Genap 2025/2026 (susulan)' },
    '986248962486439': { type: 'Tagihan UAS', semester: '20252', nim: '231011401029', amount: 400000, status: 'paid',   dueDate: '2026-07-15', note: 'Ujian Akhir Semester Genap 2025/2026' },
    '986248962486440': { type: 'Tagihan Praktikum Laboratorium', semester: '20261', nim: '221011402015', amount: 250000, status: 'unpaid', dueDate: '2027-01-10', note: 'Praktikum Basis Data' }
  };

  /* -----------------------------------------------------------------------
   * C. PULSA & PAKET DATA — mapping prefix 4 digit ke operator
   * --------------------------------------------------------------------- */
  const PROVIDERS = [
    { key: 'telkomsel', name: 'Telkomsel',       logo: 'T',   tone: 'red',    prefixes: ['0811', '0812', '0813', '0821', '0822', '0823', '0851', '0852', '0853'] },
    { key: 'xl',        name: 'XL Axiata',       logo: 'XL',  tone: 'blue',   prefixes: ['0817', '0818', '0819', '0859', '0877', '0878'] },
    { key: 'indosat',   name: 'Indosat Ooredoo', logo: 'IM3', tone: 'yellow', prefixes: ['0814', '0815', '0816', '0855', '0856', '0857', '0858'] },
    { key: 'tri',       name: 'Tri (3)',         logo: '3',   tone: 'slate',  prefixes: ['0895', '0896', '0897', '0898', '0899'] },
    { key: 'smartfren', name: 'Smartfren',       logo: 'SF',  tone: 'pink',   prefixes: ['0881', '0882', '0883', '0884', '0885', '0886', '0887', '0888', '0889'] },
    { key: 'axis',      name: 'AXIS',            logo: 'AX',  tone: 'purple', prefixes: ['0831', '0832', '0833', '0838'] }
  ];

  const PULSA_NOMINALS = [10000, 25000, 50000, 100000, 200000];
  const PULSA_CUSTOM = { min: 10000, max: 1000000, step: 1000 };

  const DATA_PACKAGES = {
    telkomsel: [
      { id: 'tsel-1', name: 'Internet OMG! 5 GB', quota: '5 GB', validity: '7 hari', price: 35000 },
      { id: 'tsel-2', name: 'Internet OMG! 15 GB', quota: '15 GB', validity: '30 hari', price: 85000 },
      { id: 'tsel-3', name: 'Combo Sakti 30 GB', quota: '30 GB + 100 mnt', validity: '30 hari', price: 125000 }
    ],
    xl: [
      { id: 'xl-1', name: 'Xtra Combo Lite 6 GB', quota: '6 GB', validity: '30 hari', price: 39000 },
      { id: 'xl-2', name: 'Xtra Combo Flex 18 GB', quota: '18 GB', validity: '30 hari', price: 79000 },
      { id: 'xl-3', name: 'Xtra Combo Plus 35 GB', quota: '35 GB', validity: '30 hari', price: 119000 }
    ],
    indosat: [
      { id: 'isat-1', name: 'Freedom Internet 7 GB', quota: '7 GB', validity: '30 hari', price: 40000 },
      { id: 'isat-2', name: 'Freedom Internet 25 GB', quota: '25 GB', validity: '30 hari', price: 90000 },
      { id: 'isat-3', name: 'Freedom U 50 GB', quota: '50 GB', validity: '30 hari', price: 135000 }
    ],
    tri: [
      { id: 'tri-1', name: 'Happy 6 GB', quota: '6 GB', validity: '14 hari', price: 25000 },
      { id: 'tri-2', name: 'Happy 22 GB', quota: '22 GB', validity: '30 hari', price: 70000 },
      { id: 'tri-3', name: 'AlwaysOn 40 GB', quota: '40 GB', validity: '30 hari', price: 105000 }
    ],
    smartfren: [
      { id: 'sf-1', name: 'Unlimited Harian 1 GB/hari', quota: '1 GB/hari', validity: '28 hari', price: 65000 },
      { id: 'sf-2', name: 'Kuota 12 GB', quota: '12 GB', validity: '30 hari', price: 50000 },
      { id: 'sf-3', name: 'Kuota 30 GB', quota: '30 GB', validity: '30 hari', price: 95000 }
    ],
    axis: [
      { id: 'axis-1', name: 'Bronet 4 GB', quota: '4 GB', validity: '30 hari', price: 30000 },
      { id: 'axis-2', name: 'Bronet 12 GB', quota: '12 GB', validity: '30 hari', price: 60000 },
      { id: 'axis-3', name: 'Owsem 24 GB', quota: '24 GB', validity: '30 hari', price: 89000 }
    ]
  };

  /* -----------------------------------------------------------------------
   * Promo carousel beranda (ilustrasi lokal di assets/)
   * --------------------------------------------------------------------- */
  const PROMOS = [
    { badge: 'Promo Spesial', title: 'Bayar Tagihan Lebih Praktis!', desc: 'Nikmati kemudahan pembayaran PLN, PDAM, internet, dan seminar dalam satu aplikasi.', cta: 'Bayar Sekarang', href: '#/tagihan', img: 'assets/promo-tagihan.svg', alt: 'Ilustrasi ponsel dengan dompet digital dan koin' },
    { badge: 'Fitur Unggulan', title: 'Bayar Biaya Kuliah Tanpa Antre', desc: 'Pilih beberapa cicilan SPP sekaligus, biaya admin cukup sekali.', cta: 'Cek Tagihan Kuliah', href: '#/kuliah', img: 'assets/promo-kuliah.svg', alt: 'Ilustrasi toga wisuda dan dokumen tagihan' },
    { badge: 'Isi Ulang', title: 'Isi Pulsa & Paket Data Instan', desc: 'Operator terdeteksi otomatis dari nomor handphone Anda.', cta: 'Isi Pulsa', href: '#/pulsa', img: 'assets/promo-pulsa.svg', alt: 'Ilustrasi ponsel dengan sinyal dan paket data' }
  ];

  /* -----------------------------------------------------------------------
   * Riwayat awal (seed) — konsisten dengan status "Lunas" pada data di atas.
   * Hanya ditanam sekali; tidak diisi ulang setelah riwayat dihapus.
   * --------------------------------------------------------------------- */
  const SEED_TRANSACTIONS = [
    {
      id: 'FKP-20260720-0001', createdAt: '2026-07-20T10:15:00+07:00', category: 'spp', title: 'Biaya Kuliah — Cicilan ke-1',
      method: 'va', bank: 'BCA', status: 'success', admin: 2500,
      items: [{ label: 'Cicilan SPP ke-1', amount: 750000 }],
      details: [{ label: 'Nama Mahasiswa', value: 'M. Fikri Avishena Parinduri' }, { label: 'NIM', value: '231011401029' }, { label: 'Program Studi', value: 'Teknik Informatika' }, { label: 'Semester', value: 'Ganjil 2026/2027' }],
      ref: { type: 'spp', nim: '231011401029', installments: [1] }
    },
    {
      id: 'FKP-20260722-0002', createdAt: '2026-07-22T13:40:00+07:00', category: 'spp-code', title: 'Biaya Kuliah — Tagihan UAS',
      method: 'teller', status: 'success', admin: 2500,
      items: [{ label: 'Tagihan UAS (Semester 20252)', amount: 400000 }],
      details: [{ label: 'Kode Tagihan', value: '986248962486439' }, { label: 'Nama Mahasiswa', value: 'M. Fikri Avishena Parinduri' }, { label: 'NIM', value: '231011401029' }, { label: 'Semester', value: '20252' }],
      ref: { type: 'spp-code', code: '986248962486439' }
    },
    {
      id: 'FKP-20260818-0003', createdAt: '2026-08-18T09:05:00+07:00', category: 'spp', title: 'Biaya Kuliah — Cicilan ke-2',
      method: 'qris', status: 'success', admin: 2500,
      items: [{ label: 'Cicilan SPP ke-2', amount: 750000 }],
      details: [{ label: 'Nama Mahasiswa', value: 'M. Fikri Avishena Parinduri' }, { label: 'NIM', value: '231011401029' }, { label: 'Program Studi', value: 'Teknik Informatika' }, { label: 'Semester', value: 'Ganjil 2026/2027' }],
      ref: { type: 'spp', nim: '231011401029', installments: [2] }
    },
    {
      id: 'FKP-20260825-0004', createdAt: '2026-08-25T19:20:00+07:00', category: 'pulsa', title: 'Pulsa Telkomsel Rp25.000',
      method: 'qris', status: 'success', admin: 1500,
      items: [{ label: 'Pulsa Rp25.000', amount: 25000 }],
      details: [{ label: 'Operator', value: 'Telkomsel' }, { label: 'Nomor Tujuan', value: '081234567890' }],
      ref: { type: 'pulsa', phone: '081234567890', provider: 'telkomsel' }
    },
    {
      id: 'FKP-20260917-0005', createdAt: '2026-09-17T08:30:00+07:00', category: 'spp', title: 'Biaya Kuliah — Cicilan ke-3',
      method: 'va', bank: 'BNI', status: 'success', admin: 2500,
      items: [{ label: 'Cicilan SPP ke-3', amount: 750000 }],
      details: [{ label: 'Nama Mahasiswa', value: 'M. Fikri Avishena Parinduri' }, { label: 'NIM', value: '231011401029' }, { label: 'Program Studi', value: 'Teknik Informatika' }, { label: 'Semester', value: 'Ganjil 2026/2027' }],
      ref: { type: 'spp', nim: '231011401029', installments: [3] }
    },
    {
      id: 'FKP-20261015-0006', createdAt: '2026-10-15T20:10:00+07:00', category: 'internet', title: 'Internet NusaNet Fiber',
      method: 'qris', status: 'success', admin: 2500,
      items: [{ label: 'Tagihan Internet', amount: 199000 }],
      details: [{ label: 'Nama Pelanggan', value: 'Lina Marlina (Contoh)' }, { label: 'ID Pelanggan', value: '99887766' }, { label: 'Periode', value: 'Oktober 2026' }],
      ref: { type: 'bill', category: 'internet', id: '99887766' }
    },
    {
      id: 'FKP-20261105-0007', createdAt: '2026-11-05T14:00:00+07:00', category: 'seminar', title: 'Seminar Tech Talk Cloud Computing',
      method: 'va', bank: 'MANDIRI', status: 'success', admin: 2500,
      items: [{ label: 'Biaya Registrasi', amount: 100000 }],
      details: [{ label: 'Nama Peserta', value: 'Rizky Maulana (Contoh)' }, { label: 'Kode Registrasi', value: 'SEMLUNAS01' }, { label: 'Acara', value: 'Tech Talk Cloud Computing' }],
      ref: { type: 'bill', category: 'seminar', id: 'SEMLUNAS01' }
    },
    {
      id: 'FKP-20261121-0008', createdAt: '2026-11-21T16:45:00+07:00', category: 'data', title: 'Paket Data XL Axiata 18 GB',
      method: 'teller', status: 'success', admin: 1500,
      items: [{ label: 'Xtra Combo Flex 18 GB', amount: 79000 }],
      details: [{ label: 'Operator', value: 'XL Axiata' }, { label: 'Nomor Tujuan', value: '081798765432' }],
      ref: { type: 'data', phone: '081798765432', provider: 'xl' }
    },
    {
      id: 'FKP-20261210-0009', createdAt: '2026-12-10T21:45:00+07:00', category: 'pln', title: 'Listrik PLN',
      method: 'va', bank: 'BRI', status: 'success', admin: 2500,
      items: [{ label: 'Tagihan Listrik', amount: 312000 }],
      details: [{ label: 'Nama Pelanggan', value: 'Rina Kartika (Contoh)' }, { label: 'ID Pelanggan', value: '456789012345' }, { label: 'Periode', value: 'Desember 2026' }],
      ref: { type: 'bill', category: 'pln', id: '456789012345' }
    },
    {
      id: 'FKP-20261212-0010', createdAt: '2026-12-12T11:25:00+07:00', category: 'pdam', title: 'Air PDAM',
      method: 'qris', status: 'success', admin: 2500,
      items: [{ label: 'Tagihan Air', amount: 64000 }],
      details: [{ label: 'Nama Pelanggan', value: 'Hendra Wijaya (Contoh)' }, { label: 'Nomor Pelanggan', value: '102030405060' }, { label: 'Periode', value: 'Desember 2026' }],
      ref: { type: 'bill', category: 'pdam', id: '102030405060' }
    }
  ];

  return {
    ADMIN_FEE, SIM_BALANCE, CATEGORIES, METHODS, BANKS,
    BILL_CATEGORIES, BILLS, UNIVERSITIES, STUDENTS, BILL_CODES,
    PROVIDERS, PULSA_NOMINALS, PULSA_CUSTOM, DATA_PACKAGES, PROMOS, SEED_TRANSACTIONS
  };
})();
