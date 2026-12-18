# Laporan Tahap 1 — FikriPay

**Proyek:** FikriPay, "Semua Pembayaran, Satu Solusi"
**Mahasiswa:** M. Fikri Avishena Parinduri, NIM 231011401029 (ganjil, prioritas tampilan desktop), kelas 07TPLE016
**Mata kuliah:** UAS Pemrograman Web, Universitas Pamulang
**Tanggal review:** 18 Desember 2026
**Status:** Tahap 1 selesai dan menunggu review. Tahap 2 belum dikerjakan.

> Semua data di aplikasi ini adalah contoh untuk simulasi akademik: nama, NIM, nomor pelanggan, nominal, saldo, nomor VA, QR, dan kode kasir. Tidak ada uang sungguhan yang ditransfer.

---

## 1. Ringkasan implementasi

Delapan ekspor Google Stitch (`references/01`–`08`) digabung menjadi satu aplikasi SPA:

- Satu header, footer, dan area `main` dipakai bersama oleh semua halaman.
- Navigasi memakai hash, misalnya `#/beranda`, `#/tagihan/pln`, `#/kuliah`, `#/struk/:id`.
- Aplikasi berjalan dengan membuka `index.html` langsung (`file://`) di Chrome. Tidak perlu server, build step, atau backend.

Pilihan teknis utama:

| Aspek | Implementasi |
|---|---|
| Markup | HTML5 semantik: `header`/`nav`/`main`/`footer`, `ol` untuk stepper, `table` untuk cicilan dan riwayat, label pada setiap input |
| Gaya | CSS3 tanpa framework. Memakai variabel desain dari `references/DESIGN.md` (Royal Blue `#2563EB`, Plus Jakarta Sans, radius, bayangan), Grid/Flexbox, breakpoint 1100/1023/767/480 px, tema gelap `[data-theme="dark"]`, dan CSS cetak |
| Script | Vanilla JS ES6+ dalam beberapa file non-module dengan `defer`, di bawah namespace `window.FP`. Tidak memakai `fetch` sehingga aman dibuka lewat `file://` |
| State | `localStorage` melalui `js/storage.js`. Ada fallback memori bila storage tidak tersedia, dan data JSON yang rusak dipulihkan disertai pesan toast |
| Checkout | Satu objek checkout tervalidasi (`js/checkout-state.js`) untuk semua kategori. Nominal selalu dihitung ulang dari `data.js`, tidak dibaca dari DOM |
| Latensi | `setTimeout` 800–1500 ms dengan token permintaan, sehingga hasil cek yang sudah usang diabaikan |
| CDN | Hanya Google Fonts (Plus Jakarta Sans) dan Material Symbols. Ilustrasi promo Stitch yang URL-nya sementara diganti SVG lokal. Bila font ikon gagal dimuat, kelas `.icons-fallback` aktif dan tombol ikon menampilkan glyph teks |

Ketentuan dari referensi Stitch dan PROMPT.md yang diterapkan:

- Logo, navbar, dan footer semua halaman mengikuti `01-homepage`.
- Panah carousel yang menutupi konten dipindah ke bawah konten.
- Ikon panah ganda pada `<select>` dihilangkan dengan `appearance:none` dan satu chevron kustom.
- Bila angka contoh di referensi bertentangan dengan soal, yang diikuti adalah soal, dan nilainya dihitung dari state aplikasi.
- File referensi dan requirements tidak diubah.

---

## 2. Struktur folder

```
FikriPay/
├── index.html                  # Shell SPA: header, nav mobile, main, footer, toast, modal
├── PROMPT.md                   # Instruksi pengerjaan (tidak diubah)
├── css/
│   └── styles.css              # Design system, komponen, dark mode, responsif, print
├── js/
│   ├── data.js                 # Data dummy: tagihan, NIM, kode, provider, paket, seed riwayat
│   ├── utils.js                # Escape HTML, format Rupiah & tanggal WIB, validasi, deteksi operator
│   ├── storage.js              # Wrapper localStorage, seed sekali, status lunas, checkout
│   ├── ui.js                   # Ikon, toast, modal aksesibel, badge, stepper, grafik CSS
│   ├── checkout-state.js       # Pembuatan & validasi ulang objek checkout
│   ├── app.js                  # Router hash, tema, menu user/mobile, reset demo
│   └── views/
│       ├── home.js             # 01 Beranda
│       ├── bills.js            # 02 Bayar Tagihan
│       ├── tuition.js          # 03 Biaya Kuliah (NIM & Kode Tagihan)
│       ├── topup.js            # 04 Pulsa & Paket Data
│       ├── checkout.js         # 05 Checkout, 06 Instruksi, 07 Struk
│       ├── history.js          # 08 Riwayat
│       └── help.js             # Bantuan/FAQ, Data Uji, Syarat, Privasi
├── assets/
│   ├── favicon.svg
│   ├── promo-tagihan.svg
│   ├── promo-kuliah.svg
│   └── promo-pulsa.svg
├── docs/
│   ├── TAHAP_1_REPORT.md       # Laporan ini
│   └── screenshots/tahap-1/    # 24 screenshot aplikasi aktual
├── references/                 # 8 ekspor Google Stitch + DESIGN.md (tidak diubah)
└── requirements/               # soal.docx, soal.txt (tidak diubah)
```

Kode aplikasi (HTML, CSS, JS) berjumlah sekitar 3.730 baris.

---

## 3. Halaman yang sudah selesai

| No | Halaman | Rute | Referensi | Status Tahap 1 |
|---|---|---|---|---|
| 1 | Beranda | `#/beranda` | 01-homepage | Selesai |
| 2 | Bayar Tagihan | `#/tagihan/{pln,pdam,internet,seminar}` | 02-bills | Selesai |
| 3 | Biaya Kuliah: NIM | `#/kuliah` | 03-tuition | Selesai |
| 3b | Biaya Kuliah: Kode Tagihan | `#/kuliah/kode` | 03-tuition | Selesai |
| 4 | Pulsa & Paket Data | `#/pulsa`, `#/pulsa/data` | 04-topup | Selesai |
| 5 | Checkout | `#/checkout` | 05-checkout | Selesai: validasi metode, bank, dan konfirmasi |
| 6 | Instruksi Pembayaran | `#/pembayaran` | 06-payment | **Kerangka saja.** Diberi label "Status pengembangan (Tahap 1)"; disambung di Tahap 2 |
| 7 | Struk | `#/struk/:id` | 07-receipt | **Sebagian.** Struk dari riwayat tampil dan Cetak berfungsi; Unduh PDF dan modal sukses ada di Tahap 2 |
| 8 | Riwayat Transaksi | `#/riwayat` | 08-history | Selesai |
| + | Bantuan/FAQ, Data Uji, Syarat & Ketentuan, Kebijakan Privasi | `#/bantuan[/syarat\|/privasi]` | (tambahan) | Selesai |
| + | Halaman 404 | rute tak dikenal | (tambahan) | Selesai |

---

## 4. Fitur yang sudah berfungsi

**Umum**
- Navbar aktif sesuai halaman, breadcrumb, judul tab browser per halaman, dan scroll ke atas saat pindah halaman.
- Mode terang/gelap untuk semua halaman, tersimpan di `fp_theme` dan diterapkan sebelum render (tanpa kedipan).
- Menu mobile (hamburger) dan dropdown user yang bisa dioperasikan dengan panah atas/bawah dan Escape.
- Reset Data Demo dengan dialog konfirmasi.
- Aksesibilitas:
  - skip link dan fokus yang terlihat;
  - `aria-live` untuk toast;
  - `role="radiogroup"`, `role="tablist"`, dan `aria-invalid`/`aria-describedby` pada error;
  - modal yang menjaga fokus di dalamnya, bisa ditutup dengan Escape, dan mengembalikan fokus ke elemen asal.
- Sanitasi: semua teks dinamis melewati `escapeHtml`, dan input dibersihkan dengan `digitsOnly`/`alnumUpper`.
- Toast success, error, dan info. Toast error dibersihkan saat pindah halaman.
- `localStorage` yang tidak tersedia atau berisi data rusak ditangani dengan pesan yang jelas.

**01 Beranda**
- Saldo simulasi Rp5.250.000 berlabel "Saldo Simulasi • hanya informasi", dengan tombol mata untuk menampilkan/menyembunyikan. Pilihannya tersimpan.
- Carousel 3 promo: tombol sebelumnya/berikutnya, titik indikator, autoplay 6 detik yang berhenti saat hover/fokus, dan CTA yang menuju halaman layanan.
- 8 layanan (PLN, PDAM, Internet, Seminar, Biaya Kuliah, Pulsa, Paket Data, Riwayat).
- Pembayaran Cepat:
  - 6 tab (Pulsa, Paket Data, PLN, PDAM, Internet, Biaya Kuliah) yang mengubah label, placeholder, dan isi form;
  - input divalidasi lalu diteruskan ke halaman tujuan; PLN/PDAM/Internet/Kuliah langsung dicek otomatis;
  - pada tab Biaya Kuliah, input 12 digit dianggap NIM dan 15 digit dianggap kode tagihan.
- 5 transaksi terakhir dari localStorage, dengan tautan ke struk.
- Grafik pengeluaran 6 bulan dengan pemilih bulan, dihitung dari transaksi tersimpan.

**02 Bayar Tagihan**
- 4 kategori (kartu radio, bisa dipilih dengan tombol panah).
- Validasi real-time dan saat submit: 8–12 digit angka, atau 8–12 karakter alfanumerik huruf besar untuk Seminar.
- Loading 800–1500 ms dengan spinner pada tombol dan skeleton.
- Hasil cek menampilkan nama, alamat/periode, tarif, nominal pokok, denda, jatuh tempo, status, dan total.
- Hasil lama dihapus saat kategori atau input berubah.
- Pesan "tidak terdaftar" untuk ID yang tidak ada.
- Tagihan lunas tidak bisa dibayar: muncul pemberitahuan dan tombol dinonaktifkan.

**03 Biaya Kuliah**
- Tab NIM dan Kode Tagihan; hasil di-reset saat berganti tab atau mengubah input.
- NIM 12 digit: identitas mahasiswa dan tabel 8 cicilan.
  - Tidak ada cicilan yang terpilih otomatis. Checkbox cicilan lunas dinonaktifkan.
  - Pilih semua hanya memilih yang belum lunas, dengan status *indeterminate*.
  - Progres (contoh: "3 dari 8 … 37,5%"), kartu total/sudah dibayar/sisa, dan ringkasan dengan admin dihitung sekali.
  - Tombol Batalkan Pilihan tersedia; Lanjutkan nonaktif bila belum ada pilihan.
- Kode tagihan 15 digit: detail tagihan, misalnya `986248962486438 | Tagihan UTS | Semester 20252 | Belum Lunas`.
- NIM atau kode yang tidak terdaftar menampilkan pesan.

**04 Pulsa & Paket Data**
- Grid 6 operator: Telkomsel, XL Axiata, Indosat Ooredoo, Tri, Smartfren, AXIS.
- Operator terdeteksi otomatis dari 4 digit awal nomor (mapping di `data.js`). Nomor divalidasi 10–13 digit, diawali 08.
- Bila operator tidak cocok, muncul peringatan dan tombol "Gunakan {operator terdeteksi}".
- Nominal Rp10.000, Rp25.000, Rp50.000, Rp100.000, dan Rp200.000, ditambah nominal bebas Rp10.000–Rp1.000.000 kelipatan Rp1.000.
- Tab Paket Data dengan 3 paket per operator.
- Preview: operator, nomor tujuan, produk, harga, admin, dan total.

**05 Checkout**
- Stepper, detail transaksi dari state, dan ringkasan biaya.
- 3 metode (Virtual Account dengan pilihan BCA/BNI/Mandiri/BRI, QRIS, Teller/Kasir) dan checkbox konfirmasi.
- "Bayar Sekarang" ditolak bila metode, bank VA, atau konfirmasi belum diisi; error tampil inline disertai toast. Data checkout divalidasi ulang sebelum lanjut.
- Checkout tetap ada setelah halaman di-refresh. Tombol Kembali menuju halaman asal.

**06 Instruksi (kerangka)**
- Tab metode terkunci, badge "Menunggu Pembayaran", tampilan timer statis 05:00, dan langkah pembayaran per metode termasuk lokasi kasir dummy.
- Ganti Metode berfungsi. Batalkan memakai dialog konfirmasi, lalu checkout dihapus dan pengguna kembali ke halaman asal.
- Placeholder VA/QR/kode dan tombol "Simulasikan Pembayaran Berhasil" dinonaktifkan dengan keterangan Tahap 2, sehingga tidak ada menu mati tanpa penjelasan.

**07 Struk**
- Dibangun dari transaksi tersimpan: ID, tanggal/waktu WIB, rincian, metode, status, dan total yang dihitung ulang.
- Cetak Struk memanggil `window.print()`; CSS cetak hanya menampilkan `.print-area` dengan warna terang.
- Unduh PDF dinonaktifkan dengan keterangan Tahap 2.

**08 Riwayat**
- 10 transaksi contoh yang hanya ditanam sekali (`fp_seeded`).
- Kartu ringkasan: total pengeluaran, jumlah transaksi, dan jumlah transaksi berhasil.
- Filter: pencarian (debounce), bulan, layanan, metode, dan status, ditambah tombol Reset Filter.
- Tabel di desktop dan kartu di mobile, 8 transaksi per halaman, dan tampilan kosong.
- Hapus Riwayat dengan modal konfirmasi. Yang dihapus hanya riwayat; status lunas tetap. Data contoh tidak muncul lagi setelah refresh.
- Grafik 6 bulan dengan sumbu nilai dan pemilih bulan akhir.

---

## 5. Fitur yang belum diimplementasikan

Fitur berikut dijadwalkan untuk Tahap 2. Di UI saat ini, setiap fitur tersebut sudah diberi tanda "Tahap 2":

| Fitur | Kebutuhan soal | Rencana |
|---|---|---|
| Nomor VA unik per bank | Wajib (3.2.A) | Tahap 2 |
| QRIS simulasi (QRCode.js) dan timer 5 menit nyata dengan status kedaluwarsa | Wajib (3.2.A) | Tahap 2 |
| Kode pembayaran teller unik | Wajib (3.2.A) | Tahap 2 |
| Proses bayar: spinner "Memproses pembayaran..." 800–1500 ms | Wajib (3.2.A, 3.3) | Tahap 2 |
| Modal sukses dan transaksi baru disimpan ke localStorage | Wajib (3.2.A) | Tahap 2 |
| Penandaan tagihan/cicilan lunas setelah bayar | Wajib | Tahap 2. Fungsi `markPaid` sudah ada di storage tetapi belum dipanggil dari alur bayar |
| Mencegah klik ganda dan idempotensi per checkout | PROMPT Tahap 2 | Tahap 2 |
| Struk untuk transaksi baru dan Unduh PDF (jsPDF) | Wajib cetak, PDF nilai tambah | Tahap 2 |
| Membatalkan checkout lama saat detail berubah | PROMPT Tahap 2 | Sebagian. Data checkout sudah divalidasi ulang setiap kali dibuka; aturan pembatalan lengkap ada di Tahap 2 |
| README.md | Wajib (7) | Tahap 3 |
| `docs/demo-script.md`, checklist pengujian, ZIP pengumpulan final | PROMPT Tahap 3 | Tahap 3 |
| Video YouTube maksimal 5 menit | Wajib (2) | Direkam dan diunggah sendiri oleh mahasiswa |
| Halaman Profil (fake login) | Opsional | Tidak direncanakan |

---

## 6. Data dummy untuk pengujian

Semua data bersifat fiktif. Daftar yang sama juga tersedia di aplikasi: menu Bantuan → Data Uji.

### Biaya admin
Tagihan, SPP, dan kode tagihan Rp2.500. Pulsa dan paket data Rp1.500. Admin dihitung sekali per transaksi.

### Listrik PLN (wajib ≥5)
| ID Pelanggan | Tagihan | Denda | Total | Status |
|---|---|---|---|---|
| `123456789012` | 245.000 | 5.000 | **252.500** | Belum lunas (contoh utama) |
| `234567890123` | 180.500 | – | 183.000 | Belum lunas |
| `345678901234` | 412.750 | 10.000 | 425.250 | Belum lunas |
| `456789012345` | 312.000 | – | – | **Lunas** (tidak bisa dibayar) |
| `567890123456` | 625.000 | – | 627.500 | Belum lunas |
| `98765432` | 98.500 | 2.500 | 103.500 | Belum lunas (8 digit) |

### PDAM (wajib ≥3)
| ID | Tagihan | Denda | Status |
|---|---|---|---|
| `11223344` | 125.000 | – | Belum lunas (total 127.500) |
| `5566778899` | 87.500 | 3.000 | Belum lunas |
| `102030405060` | 64.000 | – | **Lunas** |

### Internet (wajib ≥3)
| ID | Tagihan | Denda | Status |
|---|---|---|---|
| `1122334455` | 350.000 | – | Belum lunas |
| `556677889900` | 275.000 | 10.000 | Belum lunas (total 287.500) |
| `99887766` | 199.000 | – | **Lunas** |

### Seminar/Event (alfanumerik)
| Kode | Nominal | Status |
|---|---|---|
| `SEM2026WEB01` | 150.000 | Belum lunas (total 152.500) |
| `EVT26UIUX` | 75.000 | Belum lunas |
| `SEMLUNAS01` | 100.000 | **Lunas** |

### Biaya Kuliah: NIM (wajib ≥3, 8 cicilan)
| NIM | Cicilan | Lunas | Catatan |
|---|---|---|---|
| `231011401029` | 8 × 750.000 | 3 | Teknik Informatika, Ganjil 2026/2027. Sisa 3.750.000. Pilih ke-4 dan ke-5: subtotal 1.500.000, total **1.502.500**. Pilih semua: total 3.752.500 |
| `221011402015` | 8 × 850.000 | 5 | |
| `241011403007` | 8 × 700.000 | 0 | |
| `201011400999` | 8 × 650.000 | 8 | Semua lunas; tidak ada yang bisa dipilih |

### Biaya Kuliah: Kode Tagihan (15 digit)
| Kode | Jenis | Semester | Nominal | Status |
|---|---|---|---|---|
| `986248962486438` | Tagihan UTS | 20252 | 350.000 | Belum lunas |
| `986248962486439` | Tagihan UAS | 20252 | 400.000 | **Lunas** |
| `986248962486440` | Praktikum | 20261 | 250.000 | Belum lunas |

### Pulsa & Paket Data
| Nomor contoh | Operator terdeteksi |
|---|---|
| `081234567890` | Telkomsel. Pulsa 50.000 + admin 1.500 = **51.500** |
| `0878xxxxxxxx` | XL Axiata |
| `0857xxxxxxxx` | Indosat Ooredoo |
| `0895xxxxxxxx` | Tri |
| `0881xxxxxxxx` | Smartfren |
| `0831xxxxxxxx` | AXIS |

### Kasus negatif
- ID tidak terdaftar, misalnya `111111111111` atau `999999999999`: muncul pesan "tidak terdaftar".
- Input kurang dari 8 karakter, berisi huruf pada PLN/PDAM/Internet, atau NIM yang bukan 12 digit: error inline.
- Nomor HP tidak diawali 08 atau panjangnya di luar 10–13 digit: error inline.
- Bayar tanpa memilih metode, tanpa memilih bank VA, atau tanpa centang konfirmasi: ditolak.

### Riwayat contoh
Ada 10 transaksi berhasil dari Juli–Desember 2026, dengan total Rp3.452.000. Isinya mencakup SPP, PLN, PDAM, Internet, Seminar, Pulsa, dan Paket Data dengan metode VA, QRIS, dan Teller.

---

## 7. Hasil testing dan bug yang ditemukan

### Metode
- Pengujian otomatis memakai Chrome (puppeteer-core dengan Chrome yang terpasang) dan membuka aplikasi lewat `file:///…/index.html`. Skripnya disimpan di folder sementara, bukan di proyek.
- Semua file JS lolos `node --check`.
- Screenshot diambil otomatis di 1440×900 dan 390×844.

### Ringkasan hasil (dijalankan ulang 18-12-2026, setelah perbaikan review)

| Rangkaian | Hasil |
|---|---|
| E2E fungsional dan responsif (`test.js`) | **117/117 PASS**, 0 FAIL |
| Error console dan request gagal | 0 |
| Mode offline (semua request CDN diblokir) | Aplikasi tetap tampil tanpa error JS; `.icons-fallback` aktif |
| Pengambilan 24 screenshot | Selesai tanpa error console |

Yang dicakup oleh 117 pemeriksaan:

- **Beranda:** navigasi, toggle saldo, carousel (termasuk panah yang tidak menutupi teks), 8 layanan, tab Pembayaran Cepat, penerusan pulsa (Rp51.500), PLN otomatis (Rp252.500), dan kode UTS.
- **Tagihan:** validasi, PLN 252.500, hasil terhapus saat input berubah, tagihan lunas tidak bisa dibayar, ID tidak ditemukan, Seminar huruf besar (152.500), PDAM 127.500, dan Internet 287.500.
- **Checkout:** ditolak tanpa metode, tanpa bank, atau tanpa konfirmasi; tetap ada setelah refresh; tombol Kembali berfungsi.
- **SPP:** tidak ada pilihan otomatis, progres 37,5%, sisa 3.750.000, pilihan ke-4 dan ke-5 (1.502.500), pilih semua (3.752.500), batalkan pilihan, kode UTS/UAS, dan reset saat ganti tab.
- **Pulsa/Data:** prefix keenam operator, operator tidak cocok, nominal bebas, dan paket data.
- **Riwayat:**
  - menampilkan 10 data contoh;
  - filter, pencarian, dan pindah halaman berfungsi;
  - struk bisa dibuka;
  - fokus dan Escape pada modal;
  - hapus riwayat tidak mengisi ulang data contoh setelah reload dan tidak membuka kembali tagihan lunas.
- **Tema dan data:** tema tersimpan; Reset Data Demo menanam ulang data contoh.
- **Responsif:** tidak ada overflow horizontal pada 6 halaman × 3 lebar (1440/768/390) × 2 tema, yaitu 36 pemeriksaan.
- **Mobile dan keyboard:** menu mobile berfungsi, dan skip link menjadi elemen pertama yang mendapat fokus.

### Bug yang ditemukan dan sudah diperbaiki

| # | Bug | Penyebab | Perbaikan |
|---|---|---|---|
| 1 | Halaman Riwayat dan Bantuan melebar ke samping di 768/390 px | Item grid memakai `min-width:auto`; `.sr-only` absolut keluar dari `.table-wrap` | `min-width:0` pada anak grid; `position:relative` pada `.table-wrap` |
| 2 | Toast error dari halaman sebelumnya masih tampil di halaman baru | Toast tidak dibersihkan saat pindah rute | Toast error dihapus setiap kali rute berubah |
| 3 | Glyph pengganti ikon terpotong saat CDN offline | `height:0; overflow:hidden` | `height:auto; overflow:visible` untuk `.ms[data-fb]` |
| 4 | Reset filter riwayat berisiko memicu handler berulang | `form.reset()` di dalam handler reset | Tombol `type="button"` dan reset field secara manual |
| 5 | Panah carousel menutupi teks banner, dan ikon panah dropdown ganda (bawaan referensi) | Markup Stitch | Kontrol carousel dipindah ke bawah konten; `appearance:none` dengan satu chevron |
| 6 | **(Ditemukan saat review ini.)** Ikon centang pada langkah stepper yang sudah selesai hilang di layar ≤480 px | Selector `.stepper .step span:not(.step-dot)` ikut menyembunyikan `<span class="ms">` di dalam `.step-dot` | Selector diubah menjadi anak langsung (`.step > span:not(.step-dot)`); diverifikasi lewat screenshot `mobile-05-checkout.png` |

### Temuan kecil yang belum diperbaiki (non-blocking)

- **Toast sukses terbawa ke halaman berikutnya.** Contohnya, "Tagihan ditemukan." masih tampil sekitar 3,8 detik di halaman checkout. Di layar 390 px toast ini sempat menutupi sebagian konten. Saran: tutup semua toast saat pindah rute, atau letakkan toast di bawah pada layar mobile.
- **Tabel cicilan SPP di 390 px perlu digeser ke samping** untuk melihat kolom Status. Tabel bisa di-scroll dan halaman tidak overflow. Saran: tampilan kartu seperti di halaman Riwayat.
- **Ikon kotak layanan di Beranda kosong saat CDN Material Symbols gagal dimuat.** Labelnya tetap terbaca.
- **Belum diuji:** hasil dialog cetak atau kertas dari `window.print()` (CSS cetak sudah ada, tetapi pratinjau cetak belum diverifikasi), browser selain Chrome, dan pembaca layar sungguhan.

### Screenshot (`docs/screenshots/tahap-1/`)

Ada 24 file PNG full-page. Semuanya diambil dari aplikasi aktual, bukan dari desain Stitch:

| Halaman | Desktop 1440 px | Mobile 390 px |
|---|---|---|
| Beranda | `desktop-01-beranda.png` | `mobile-01-beranda.png` |
| Tagihan PLN (hasil cek) | `desktop-02-tagihan-pln.png` | `mobile-02-tagihan-pln.png` |
| Kuliah NIM (cicilan ke-4 dan ke-5 dipilih) | `desktop-03a-kuliah-nim.png` | `mobile-03a-kuliah-nim.png` |
| Kuliah Kode UTS | `desktop-03b-kuliah-kode.png` | `mobile-03b-kuliah-kode.png` |
| Pulsa (preview 51.500) | `desktop-04-pulsa.png` | `mobile-04-pulsa.png` |
| Checkout (VA BCA) | `desktop-05-checkout.png` | `mobile-05-checkout.png` |
| Instruksi Pembayaran | `desktop-06-pembayaran.png` | `mobile-06-pembayaran.png` |
| Struk | `desktop-07-struk.png` | `mobile-07-struk.png` |
| Riwayat | `desktop-08-riwayat.png` | `mobile-08-riwayat.png` |
| Bantuan | `desktop-09-bantuan.png` | `mobile-09-bantuan.png` |
| Beranda (gelap) | `desktop-dark-01-beranda.png` | `mobile-dark-01-beranda.png` |
| Riwayat (gelap) | `desktop-dark-08-riwayat.png` | `mobile-dark-08-riwayat.png` |

---

## 8. Kesesuaian dengan soal dan rubrik UAS

### Persyaratan soal

| Persyaratan | Status | Keterangan |
|---|---|---|
| 4–5 section SPA (Beranda, Tagihan, Kuliah, Pulsa, Riwayat) | ✅ | Ditambah Checkout, Instruksi, Struk, Bantuan, dan 404 |
| A. Form tagihan, Cek Tagihan, validasi 8–12 digit / alfanumerik Seminar | ✅ | |
| A. Hasil cek: nama, alamat/periode, pokok + denda, total, jatuh tempo | ✅ | |
| A. 3 metode pembayaran (VA + bank, QRIS + timer, Teller + lokasi) | ⚠️ Sebagian | Pemilihan dan instruksi sudah ada; VA/QR/kode unik dan timer nyata di Tahap 2 |
| A. Bayar Sekarang, spinner "Memproses pembayaran...", modal sukses, struk, simpan transaksi | ⚠️ Sebagian | Validasi Bayar Sekarang sudah ada; proses dan penyimpanan di Tahap 2 |
| B. NIM 12 digit, Lihat Tagihan Semester, 8 cicilan, kolom No/Deskripsi/Jumlah/Status/Checkbox | ✅ | |
| B. Pilih beberapa cicilan, total otomatis | ✅ | |
| B. Input Kode Tagihan (contoh 986248962486438 UTS 20252) | ✅ | |
| C. Grid 6 provider, validasi HP 10–13 digit diawali 08 | ✅ | Logo berupa ikon dan inisial, bukan logo merek asli |
| C. Nominal 10K–200K + custom, paket data, preview | ✅ | |
| 3.3 Responsive, validasi, konten dinamis, state, toast, loading, modal | ✅ | |
| 3.3 Riwayat dengan tabel dan filter | ✅ | |
| 3.3 Print struk (`window.print()` + CSS print) | ✅ / ⚠️ | Berfungsi untuk struk riwayat; struk transaksi baru di Tahap 2 |
| 4.2 Data: ≥5 PLN, ≥3 PDAM, ≥3 Internet, ≥3 NIM × 6–8 cicilan, mapping prefix | ✅ | 6 PLN, 3 PDAM, 3 Internet, 3 Seminar, 4 NIM × 8 |
| Edge case: NIM tidak terdaftar, tagihan lunas, HP tidak valid, bayar tanpa metode, hapus riwayat | ✅ | Semua diuji otomatis |
| Opsional: Bantuan/FAQ, dark mode | ✅ | Halaman profil tidak dibuat |
| README, video YouTube | ❌ | Tahap 3 / manual |

### Perkiraan posisi terhadap rubrik (setelah Tahap 1)

| Aspek | Bobot | Kondisi saat ini |
|---|---|---|
| Fungsionalitas Fitur | 35% | Alur Biaya Kuliah lengkap sampai checkout. Ketiga metode pembayaran **belum** menghasilkan VA/QR/kode atau menyimpan transaksi. Ini kekurangan terbesar dan menjadi fokus Tahap 2 |
| Kualitas UI/UX | 25% | Konsisten dengan Stitch; desktop 1440 px rapi; responsif hingga 360 px; loading, toast, empty state, dark mode, dan fitur aksesibilitas sudah ada |
| Kualitas Kode JS | 20% | Modular (data/utils/storage/ui/checkout/views), validasi ketat, sanitasi, localStorage yang aman, dan komentar di setiap file. 117 pemeriksaan otomatis lulus |
| Kreativitas & Ekstra | 10% | Brand sendiri, dark mode, grafik statistik CSS, carousel, Pembayaran Cepat, dan halaman Data Uji. PDF (jsPDF) belum |
| Dokumentasi & Presentasi | 10% | Baru laporan ini. README, skrip demo, dan video belum ada |

**Kesimpulan:** Tahap 1 sudah memenuhi target PROMPT.md, yaitu UI semua halaman, data layanan, dan objek checkout yang siap dipakai. Aplikasi **belum siap dikumpulkan**, karena alur pembayaran wajib (3 metode sampai struk tersimpan) dan README belum ada.

---

## 9. Rekomendasi pekerjaan Tahap 2

Urutan prioritas:

1. **Mesin pembayaran di `#/pembayaran`:**
   - VA unik dari prefix bank, kode teller unik, dan QRIS memakai QRCode.js (CDN) dengan fallback placeholder bertanda SIMULASI;
   - tombol salin;
   - timer 5 menit berdasarkan waktu berakhir yang tersimpan di checkout, sehingga tetap berjalan benar setelah refresh;
   - status kedaluwarsa yang memblokir proses dan menawarkan pembuatan ulang.
2. **Konfirmasi pembayaran:**
   - spinner "Memproses pembayaran..." 800–1500 ms;
   - tombol dikunci terhadap klik ganda, dan idempotensi per `checkout.id`;
   - `checkout.current()` divalidasi ulang sebelum commit;
   - `addTransaction` dan `markPaid` dipanggil hanya setelah sukses, lalu checkout dihapus.
3. **Hasil:** modal sukses yang aksesibel, lalu `#/struk/:id` untuk transaksi baru. Unduh PDF dengan jsPDF, dengan fallback ke `window.print()` bila CDN gagal.
4. **Pembaruan otomatis:** transaksi terbaru, grafik Beranda/Riwayat, progres SPP, dan status lunas di halaman tagihan.
5. **Uji E2E sesuai PROMPT:** PLN melalui VA (252.500), SPP ke-4 dan ke-5 melalui QRIS (1.502.500), dan pulsa Telkomsel melalui Teller (51.500). Juga refresh di tengah alur, kedaluwarsa, klik ganda, dan batal.
6. **Perbaikan kecil dari review ini:**
   - tutup toast sukses saat pindah rute;
   - tampilan kartu untuk tabel cicilan di layar ≤480 px;
   - fallback ikon untuk kotak layanan Beranda saat CDN offline;
   - verifikasi pratinjau cetak secara manual.

Setelah Tahap 2, Tahap 3 berisi: README lengkap dengan screenshot aktual, `docs/demo-script.md` (maksimal 5 menit), checklist PASS/FAIL/NOT RUN, dan ZIP pengumpulan final tanpa `references/`, `requirements/`, dan `PROMPT.md`.
