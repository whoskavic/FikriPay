# FikriPay — Semua Pembayaran, Satu Solusi

FikriPay adalah aplikasi web **simulasi** pembayaran tagihan dan pembelian pulsa dalam bentuk Single Page Application (SPA). Aplikasi ini dibuat untuk tugas UAS mata kuliah Pemrograman Web.

Layanan yang tersedia:
- Listrik PLN, PDAM, Internet, dan Seminar/Event.
- Biaya kuliah (cicilan SPP dan kode tagihan).
- Pulsa dan paket data.

Seluruh proses berjalan di browser:
- Data dummy berasal dari `js/data.js`.
- Transaksi, status lunas, dan preferensi disimpan di `localStorage`.
- Pembayaran (Virtual Account, QRIS, Teller) hanya disimulasikan.

> ⚠️ **Aplikasi ini hanya simulasi akademik.** Tidak ada uang sungguhan, tidak terhubung ke bank, PLN, operator seluler, atau kampus mana pun. Nama, alamat, nomor pelanggan, NIM, nominal, nomor VA, kode QR, dan kode kasir semuanya **contoh fiktif**. Kode QR sengaja tidak memakai format QRIS asli sehingga tidak dapat dipindai untuk membayar.

## Akses Aplikasi

| | Link |
|---|---|
| 🌐 Live Website (Vercel) | https://fikripay.vercel.app/ |
| 💻 GitHub Repository | https://github.com/whoskavic/FikriPay |
| 🎬 Video Tutorial (YouTube) | https://youtu.be/l3I9Ju-CuDg |

## Identitas Mahasiswa

| | |
|---|---|
| Nama | M. Fikri Avishena Parinduri |
| NIM | 231011401029 |
| Kelas | 07TPLE016 |
| Mata kuliah | Pemrograman Web — UAS |
| Kampus | Universitas Pamulang |

## Cara Menjalankan

1. Ekstrak ZIP lalu buka folder `FikriPay`.
2. **Klik dua kali `index.html`.** Aplikasi langsung terbuka di browser melalui `file://`, tanpa server, instalasi, atau build. Browser yang diuji adalah Google Chrome.
3. Gunakan data uji di bagian [Data Dummy](#data-dummy-untuk-demonstrasi).

**Koneksi internet:**
- Saat online, aplikasi memuat font Plus Jakarta Sans, ikon Material Symbols, QRCode.js, dan jsPDF dari CDN.
- Saat offline, aplikasi tetap berjalan:
  - font memakai font sistem;
  - ikon diganti glyph sederhana;
  - QRCode.js dan jsPDF dimuat dari salinan lokal di `assets/vendor/`.

**Tips demo:**
- Menu profil (kanan atas) → **Reset Data Demo** mengembalikan semua data ke kondisi awal.
- Tanpa pilihan tema yang tersimpan, tema awal mengikuti pengaturan terang/gelap sistem operasi. Tombol bulan/matahari di header mengganti tema, dan pilihan tersebut disimpan.

**Link demo:** https://fikripay.vercel.app/ — aplikasi juga tetap dapat dijalankan lokal dengan membuka `index.html`.

## Teknologi

| Teknologi | Kegunaan |
|---|---|
| HTML5 semantik | Struktur SPA: header, `main` untuk view, footer, landmark, dan ARIA |
| CSS3 | CSS variables (tema terang/gelap), Grid, Flexbox, media query 1100 / 1023 / 767 / 600 / 480 px, dan CSS cetak |
| JavaScript ES6+ (vanilla) | Router hash, view modular, validasi, state, simulasi pembayaran. Script biasa dengan `defer` (bukan ES module) agar bisa berjalan di `file://` |
| `localStorage` | Riwayat transaksi, status lunas, checkout aktif, tema, dan nomor urut. Ada fallback memori bila `localStorage` tidak tersedia |
| [QRCode.js](https://github.com/davidshimjs/qrcodejs) 1.0.0 | Kode QR simulasi (CDN + SRI, salinan lokal sebagai fallback) |
| [jsPDF](https://github.com/parallax/jsPDF) 2.5.1 | Unduh struk PDF (CDN + SRI, salinan lokal sebagai fallback) |
| Google Fonts (Plus Jakarta Sans) & Material Symbols | Tipografi dan ikon, dengan fallback |

Aplikasi tidak memakai framework, backend, database, atau API eksternal. Lisensi pustaka pihak ketiga ada di [`assets/vendor/LICENSES.md`](assets/vendor/LICENSES.md).

## Fitur

### Umum
- **SPA dengan hash routing:**
  - Beranda, Bayar Tagihan, Biaya Kuliah, Pulsa & Paket Data, Riwayat (5 menu utama).
  - Checkout, Instruksi Pembayaran, Struk, Bantuan/FAQ, dan halaman 404.
  - Navbar menandai halaman aktif, dan ada breadcrumb.
- **Responsif:** prioritas desktop 1440 px, juga rapi di tablet 768 px dan mobile 360–390 px. Di mobile tersedia menu hamburger, tabel riwayat dan cicilan SPP berubah menjadi kartu, dan toast tampil di atas.
- **Mode gelap/terang** di semua halaman, tersimpan setelah refresh.
- **Aksesibilitas:**
  - skip link, fokus yang terlihat, dan navigasi keyboard (tab, radio, dropdown dengan panah dan Escape);
  - label pada setiap input, `aria-invalid`/`aria-describedby` untuk error, `aria-live` untuk toast dan hasil;
  - modal dengan fokus yang terkunci di dalamnya.
- **Umpan balik:** toast success/error/info, spinner dan skeleton saat memuat (800–1500 ms), modal konfirmasi, dan tampilan kosong.
- **Keamanan input:** semua teks dinamis di-escape, dan input disaring (hanya angka / alfanumerik huruf besar).

### Beranda
- Saldo simulasi Rp5.250.000 (hanya informasi) dengan tombol sembunyikan/tampilkan.
- Carousel 3 promo dengan tombol, indikator, autoplay, dan CTA.
- 8 layanan: PLN, PDAM, Internet, Seminar, Biaya Kuliah, Pulsa, Paket Data, Riwayat.
- Pembayaran Cepat: 6 tab yang mengubah form dan meneruskan input ke halaman layanan.
- 5 transaksi terakhir dan grafik pengeluaran 6 bulan, dihitung dari transaksi tersimpan.

### A. Tagihan Umum (PLN, PDAM, Internet, Seminar)
- Validasi real-time dan saat submit:
  - ID 8–12 digit angka;
  - Seminar memakai kode alfanumerik 8–12 karakter.
- Tombol **Cek Tagihan** menampilkan loading, lalu hasil: nama, alamat, periode, tarif/golongan, tagihan pokok, denda, admin, jatuh tempo, status, dan total.
- ID yang tidak terdaftar memunculkan pesan. Tagihan yang sudah **Lunas** tidak bisa dibayar lagi.

### B. Biaya Kuliah
- **Cari berdasarkan NIM (12 digit):**
  - identitas mahasiswa dan tabel 8 cicilan (No, Deskripsi, Jumlah, Status, Checkbox);
  - pilih beberapa cicilan sekaligus, atau "pilih semua yang belum lunas";
  - total dihitung otomatis;
  - progres pembayaran (contoh: 3 dari 8 → 5 dari 8, 62,5%), serta kartu total/sudah dibayar/sisa.
- **Cari berdasarkan kode tagihan (15 digit):** contoh `986248962486438 | Tagihan UTS | Semester 20252 | Belum Lunas`.
- NIM atau kode yang tidak terdaftar memunculkan pesan. Cicilan yang sudah lunas tidak bisa dipilih.

### C. Pulsa & Paket Data
- Grid 6 operator: Telkomsel, XL Axiata, Indosat Ooredoo, Tri, Smartfren, AXIS. Logo ditampilkan sebagai monogram, bukan logo resmi.
- Validasi nomor HP 10–13 digit yang diawali `08`. Operator terdeteksi otomatis dari 4 digit awal.
- Nominal Rp10.000–Rp200.000 atau nominal bebas Rp10.000–Rp1.000.000. Tersedia juga 3 paket data per operator.
- Preview pembelian lengkap dengan biaya admin.

### Checkout, Pembayaran, dan Struk
- **Checkout:** ringkasan transaksi dan pilihan 3 metode pembayaran. Untuk VA, pilih bank BCA, BNI, Mandiri, atau BRI. Bayar ditolak bila metode, bank, atau persetujuan belum dipilih.
- **Instruksi pembayaran:** nomor VA / QR / kode kasir yang unik, tombol **Salin**, hitung mundur, dan batas waktu.
  - Timer tetap akurat setelah refresh.
  - Kode bisa kedaluwarsa, dan tersedia tombol "Buat Kode Baru".
  - Tersedia Ganti Metode dan Batalkan Pembayaran (dengan dialog konfirmasi).
- **Simulasikan Pembayaran Berhasil:**
  - spinner "Memproses pembayaran..." selama 800–1500 ms;
  - mencegah klik ganda dan transaksi ganda;
  - checkout dan status tagihan divalidasi ulang sebelum disimpan;
  - penyimpanan bersifat atomik: bila `localStorage` gagal, tidak ada data yang setengah tersimpan.
- **Setelah berhasil:**
  - muncul modal "Pembayaran Berhasil", transaksi disimpan, dan tagihan/cicilan/kode ditandai **Lunas**;
  - progres SPP, riwayat, transaksi terakhir, dan grafik ikut diperbarui.
- **Struk:**
  - **Cetak Struk**: hanya area struk yang dicetak;
  - **Unduh PDF** dengan jsPDF; bila jsPDF gagal dimuat, tersedia opsi Cetak / Simpan sebagai PDF;
  - struk bisa dibuka lagi dari Riwayat.

### Riwayat Transaksi
- Tabel di desktop dan kartu di mobile, 8 transaksi per halaman.
- Pencarian (judul, ID, nomor pelanggan, kode bayar), serta filter bulan, layanan, metode, dan status.
- Kartu ringkasan (total pengeluaran, jumlah transaksi) dan grafik pengeluaran 6 bulan.
- **Hapus Riwayat** dengan konfirmasi. Status lunas tidak ikut terhapus.

### Bantuan
- FAQ, syarat & ketentuan, kebijakan privasi (simulasi), dan daftar data uji.

## Tiga Metode Pembayaran (Simulasi)

| Metode | Kode yang dibuat | Batas waktu | Cara simulasi |
|---|---|---|---|
| **Virtual Account** (BCA, BNI, Mandiri, BRI) | 16 digit: prefix bank (BCA `39001`, BNI `98808`, Mandiri `89508`, BRI `26215`) + nomor urut + angka acak. Ditampilkan per 4 digit, misalnya `3900 1000 0145 2871` | 24 jam | Instruksi sesuai bank (ATM / m-banking). Salin nomor VA, lalu klik **Simulasikan Pembayaran Berhasil** |
| **QRIS** | Kode QR simulasi (QRCode.js) berlabel "KODE QR SIMULASI" dengan nomor referensi `QRS…` | **5 menit** | Hitung mundur 05:00. Saat habis, QR diburamkan, tombol bayar nonaktif, dan tersedia **Buat Kode QR Baru** |
| **Teller / Kasir** | Kode pembayaran unik, misalnya `FPK-0003-7KQ2M` | 24 jam | Tunjukkan kode di salah satu dari 3 lokasi kasir dummy, lalu klik **Simulasikan Pembayaran Berhasil** |

Setiap kode unik karena memakai nomor urut tersimpan ditambah angka acak (`crypto.getRandomValues`). Kode dan batas waktunya disimpan bersama checkout, sehingga refresh tidak mengubah kode atau mereset timer. Mengganti metode atau bank membatalkan kode lama.

## Data Dummy untuk Demonstrasi

Semua data fiktif. Daftar yang sama tersedia di aplikasi: **Bantuan → Data Uji**. Biaya admin Rp2.500 untuk tagihan dan kuliah, Rp1.500 untuk pulsa dan paket data.

**Listrik PLN**

| ID Pelanggan | Tagihan | Denda | Total bayar | Status |
|---|---|---|---|---|
| `123456789012` | 245.000 | 5.000 | **252.500** | Belum lunas (contoh utama) |
| `234567890123` | 180.500 | – | 183.000 | Belum lunas |
| `345678901234` | 412.750 | 10.000 | 425.250 | Belum lunas |
| `456789012345` | 312.000 | – | – | **Lunas** |
| `567890123456` | 625.000 | – | 627.500 | Belum lunas |
| `98765432` | 98.500 | 2.500 | 103.500 | Belum lunas |

**PDAM**

| ID | Total bayar | Status |
|---|---|---|
| `11223344` | 127.500 | Belum lunas |
| `5566778899` | 93.000 | Belum lunas |
| `102030405060` | – | **Lunas** |

**Internet**

| ID | Total bayar | Status |
|---|---|---|
| `1122334455` | 352.500 | Belum lunas |
| `556677889900` | 287.500 | Belum lunas |
| `99887766` | – | **Lunas** |

**Seminar / Event**

| Kode | Total bayar | Status |
|---|---|---|
| `SEM2026WEB01` | 152.500 | Belum lunas |
| `EVT26UIUX` | 77.500 | Belum lunas |
| `SEMLUNAS01` | – | **Lunas** |

**Biaya Kuliah: NIM (8 cicilan per semester)**

| NIM | Cicilan | Sudah lunas | Catatan |
|---|---|---|---|
| `231011401029` | 8 × 750.000 | 3 | Cicilan ke-4 + ke-5 = 1.500.000 + admin = **1.502.500**. Setelah dibayar: 5 dari 8 (62,5%), sisa 2.250.000 |
| `221011402015` | 8 × 850.000 | 5 | |
| `241011403007` | 8 × 700.000 | 0 | |
| `201011400999` | 8 × 650.000 | 8 | Semua lunas |

**Biaya Kuliah: Kode Tagihan (15 digit)**

| Kode | Jenis | Semester | Total bayar | Status |
|---|---|---|---|---|
| `986248962486438` | Tagihan UTS | 20252 | 352.500 | Belum lunas |
| `986248962486439` | Tagihan UAS | 20252 | – | **Lunas** |
| `986248962486440` | Praktikum | 20261 | 252.500 | Belum lunas |

**Pulsa & Paket Data**

| Nomor contoh | Operator terdeteksi |
|---|---|
| `081234567890` | Telkomsel. Pulsa 50.000 + admin 1.500 = **51.500** |
| `087812345678` | XL Axiata |
| `085712345678` | Indosat Ooredoo |
| `089512345678` | Tri |
| `088112345678` | Smartfren |
| `083112345678` | AXIS |

**Kasus negatif:**
- ID `111111111111` atau NIM `999999999999`: tidak terdaftar.
- ID kurang dari 8 digit: error validasi.
- Nomor HP `0712345678`: tidak valid.
- Membayar tanpa memilih metode: ditolak.
- Membayar ID yang sudah lunas: ditolak.

**Riwayat awal:** 10 transaksi contoh (Juli–Desember 2026) yang dimasukkan sekali saat aplikasi pertama dibuka.

## Struktur Folder

```
FikriPay/
├── index.html                 # Kerangka SPA: header, <main> view, footer, script defer
├── css/
│   └── styles.css             # Design system (variabel tema), layout, komponen, responsif, cetak
├── js/
│   ├── data.js                # Data dummy: tagihan, mahasiswa, kode tagihan, operator, paket, seed riwayat
│   ├── utils.js               # Format rupiah/tanggal, sanitasi, validasi, loader pustaka, salin teks
│   ├── storage.js             # Wrapper localStorage, riwayat, status lunas, commit transaksi atomik
│   ├── ui.js                  # Ikon (dengan fallback), toast, modal, badge, stepper, skeleton
│   ├── checkout-state.js      # State checkout: dibangun ulang & divalidasi dari data + status lunas
│   ├── payment.js             # Sesi VA/QRIS/Teller, kode unik, kedaluwarsa, proses bayar anti-duplikasi
│   ├── pdf.js                 # Struk PDF dengan jsPDF
│   ├── app.js                 # Router hash, tema, header/menu, reset demo
│   └── views/
│       ├── home.js            # Beranda
│       ├── bills.js           # Bayar Tagihan
│       ├── tuition.js         # Biaya Kuliah
│       ├── topup.js           # Pulsa & Paket Data
│       ├── checkout.js        # Checkout, Instruksi Pembayaran, Struk
│       ├── history.js         # Riwayat Transaksi
│       └── help.js            # Bantuan / FAQ / Data Uji
├── assets/
│   ├── favicon.svg, promo-*.svg
│   └── vendor/                # qrcode.min.js, jspdf.umd.min.js (fallback offline) + LICENSES.md
├── docs/
│   ├── FINAL_REPORT.md        # Laporan akhir & hasil pengujian
│   ├── MANUAL_TEST.md         # Langkah uji manual + expected result
│   ├── VIDEO_TUTORIAL_CHECKLIST.md
│   └── screenshots/
│       ├── final/             # Halaman utama (desktop & mobile, terang & gelap)
│       └── tahap-2/           # Alur pembayaran, struk, cetak, PDF
└── README.md
```

## Screenshot Aplikasi

Semua gambar di bawah adalah **screenshot aplikasi aktual** yang diambil otomatis dari Chrome. Ini bukan desain mockup.

### Desktop (1440 px)

| Beranda | Bayar Tagihan (PLN) |
|---|---|
| ![Beranda desktop](docs/screenshots/final/desktop-01-beranda.png) | ![Tagihan PLN desktop](docs/screenshots/final/desktop-02-tagihan-pln.png) |
| **Biaya Kuliah (NIM)** | **Biaya Kuliah (Kode UTS)** |
| ![Biaya kuliah NIM](docs/screenshots/final/desktop-03-biaya-kuliah-nim.png) | ![Kode tagihan UTS](docs/screenshots/final/desktop-04-biaya-kuliah-kode-uts.png) |
| **Pulsa & Paket Data** | **Riwayat Transaksi** |
| ![Pulsa desktop](docs/screenshots/final/desktop-05-pulsa-paket-data.png) | ![Riwayat desktop](docs/screenshots/final/desktop-06-riwayat.png) |
| **Checkout (VA BCA)** | **Instruksi Virtual Account** |
| ![Checkout](docs/screenshots/tahap-2/desktop-01-checkout-va-bca.png) | ![Instruksi VA](docs/screenshots/tahap-2/desktop-02-instruksi-virtual-account.png) |
| **Instruksi QRIS (5 menit)** | **Instruksi Teller/Kasir** |
| ![QRIS](docs/screenshots/tahap-2/desktop-06-instruksi-qris.png) | ![Teller](docs/screenshots/tahap-2/desktop-08-instruksi-teller-kasir.png) |
| **Modal Pembayaran Berhasil** | **Struk** |
| ![Modal sukses](docs/screenshots/tahap-2/desktop-04-modal-pembayaran-berhasil.png) | ![Struk](docs/screenshots/tahap-2/desktop-05-struk-pln.png) |
| **Progres SPP setelah bayar (5/8)** | **Struk PDF (jsPDF)** |
| ![Progres SPP](docs/screenshots/tahap-2/desktop-07-progres-spp-setelah-bayar.png) | ![PDF](docs/screenshots/tahap-2/desktop-18-struk-pdf-jspdf.png) |
| **Mode Gelap — Beranda** | **Mode Gelap — Instruksi QRIS** |
| ![Dark beranda](docs/screenshots/final/desktop-dark-01-beranda.png) | ![Dark QRIS](docs/screenshots/tahap-2/desktop-dark-12-instruksi-qris.png) |

### Mobile (390 px)

| Beranda | Tagihan PLN | Biaya Kuliah (kartu cicilan) |
|---|---|---|
| ![Beranda mobile](docs/screenshots/final/mobile-01-beranda.png) | ![PLN mobile](docs/screenshots/final/mobile-02-tagihan-pln.png) | ![SPP mobile](docs/screenshots/final/mobile-03-biaya-kuliah-nim.png) |
| **Pulsa** | **Instruksi VA** | **QRIS** |
| ![Pulsa mobile](docs/screenshots/final/mobile-05-pulsa-paket-data.png) | ![VA mobile](docs/screenshots/tahap-2/mobile-02-instruksi-virtual-account.png) | ![QRIS mobile](docs/screenshots/tahap-2/mobile-06-instruksi-qris.png) |
| **Pembayaran Berhasil** | **Riwayat** | **Mode Gelap** |
| ![Sukses mobile](docs/screenshots/tahap-2/mobile-04-modal-pembayaran-berhasil.png) | ![Riwayat mobile](docs/screenshots/final/mobile-06-riwayat.png) | ![Dark mobile](docs/screenshots/final/mobile-dark-01-beranda.png) |

Screenshot lain ada di folder [`docs/screenshots/`](docs/screenshots/), termasuk contoh PDF struk (`tahap-2/struk-contoh-jspdf.pdf`) dan print preview (`tahap-2/struk-print-preview-chrome.pdf`).

## Masalah yang Ditemui & Resolusinya

| Masalah | Resolusi |
|---|---|
| ES module dan `fetch` data lokal tidak bisa dipakai di `file://` | Script biasa dengan `defer` dan namespace `window.FP`. Data ditulis langsung di `data.js` |
| CDN bisa gagal (offline) | Fallback font sistem, glyph pengganti untuk ikon, dan salinan lokal QRCode.js/jsPDF di `assets/vendor/`. Bila keduanya gagal: pola QR simulasi berupa SVG dan opsi "Cetak / Simpan sebagai PDF" |
| Timer QRIS kembali ke 05:00 setelah refresh | Waktu kedaluwarsa (`expiresAt`) disimpan bersama checkout, dan sisa waktu dihitung dari jam sistem |
| Klik ganda pada "Simulasikan Pembayaran Berhasil" bisa membuat transaksi ganda | Kunci proses per checkout, ID transaksi dipesan di awal, dan commit idempoten |
| Tagihan bisa sudah dibayar di tab lain saat pembayaran sedang diproses | Validasi ulang checkout dan status lunas tepat sebelum disimpan |
| Kegagalan `localStorage` di tengah penyimpanan | Commit atomik: riwayat ditulis lebih dulu, lalu status lunas. Bila langkah kedua gagal, riwayat dikembalikan (rollback) |
| Toast terbawa ke halaman lain dan menutupi konten di mobile | Toast lama dibersihkan setiap pindah halaman, dan toast mobile ditampilkan di atas |
| Tabel cicilan SPP harus digeser ke samping di mobile | Di layar ≤600 px, setiap cicilan ditampilkan sebagai kartu |

## Pengujian

Ringkasan hasil pengujian otomatis (Chrome, `file://`) dan daftar yang belum diuji ada di [`docs/FINAL_REPORT.md`](docs/FINAL_REPORT.md). Langkah uji manual ada di [`docs/MANUAL_TEST.md`](docs/MANUAL_TEST.md).

## Video Tutorial

Video tutorial (maksimal 5 menit) direkam dan diunggah ke YouTube oleh mahasiswa. Urutan demonstrasinya ada di [`docs/VIDEO_TUTORIAL_CHECKLIST.md`](docs/VIDEO_TUTORIAL_CHECKLIST.md).

**Link YouTube:** https://youtu.be/l3I9Ju-CuDg

---

© 2026 FikriPay — aplikasi simulasi untuk keperluan akademik.
