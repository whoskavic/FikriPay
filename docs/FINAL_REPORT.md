# Laporan Akhir — FikriPay (UAS Pemrograman Web)

| | |
|---|---|
| Aplikasi | **FikriPay** — "Semua Pembayaran, Satu Solusi" |
| Mahasiswa | M. Fikri Avishena Parinduri — NIM 231011401029 — Kelas 07TPLE016 |
| Kampus | Universitas Pamulang |
| Tanggal laporan | 18 Desember 2026 |
| Cara menjalankan | Klik dua kali `index.html` (Chrome, `file://`, tanpa server) |

---

## 1. Ringkasan Project

FikriPay adalah SPA simulasi pembayaran digital. Pengguna bisa:
- mengecek dan membayar tagihan **PLN, PDAM, Internet, dan Seminar/Event**;
- membayar **Biaya Kuliah**, baik cicilan SPP per NIM maupun kode tagihan 15 digit;
- membeli **Pulsa & Paket Data** untuk 6 operator.

Pembayaran dilakukan dengan tiga metode simulasi:
- **Virtual Account**: BCA, BNI, Mandiri, atau BRI;
- **QRIS**: kode QR dengan batas waktu 5 menit;
- **Teller/Kasir**: kode pembayaran unik.

Setelah pembayaran berhasil, aplikasi:
- menampilkan modal sukses dan struk (bisa dicetak atau diunduh sebagai PDF);
- menyimpan transaksi ke `localStorage`;
- menandai tagihan sebagai Lunas;
- memperbarui progres SPP, riwayat, dan statistik pengeluaran.

**Teknologi dan struktur:**
- Dibangun dengan HTML5, CSS3, dan JavaScript ES6+ tanpa framework, ditambah QRCode.js dan jsPDF dari CDN. Kedua pustaka juga punya salinan lokal di `assets/vendor/` sebagai fallback.
- Kode dipisah per modul: data, utilitas, storage, UI, state checkout, mesin pembayaran, PDF, router, dan 7 file view. Totalnya ±4.470 baris kode aplikasi.

**Proses pengerjaan:** tiga tahap.
- Tahap 1: UI dan data layanan.
- Tahap 2: pemrosesan pembayaran, transaksi, dan struk.
- Tahap 3: finalisasi, dokumentasi, dan pengujian akhir.

Tahap 3 tidak menambah fitur dan tidak mengubah desain.

---

## 2. Kesesuaian dengan Requirement UAS

### 2.1 Halaman / section (soal 3.1)

| Requirement | Status | Keterangan |
|---|---|---|
| 4–5 section SPA via navbar | ✅ | 5 menu utama: Beranda, Bayar Tagihan, Biaya Kuliah, Pulsa & Paket Data, Riwayat. Ditambah Checkout, Instruksi, Struk, Bantuan, 404 |
| Opsional: Bantuan/FAQ | ✅ | FAQ, syarat & ketentuan, kebijakan privasi, data uji |
| Opsional: Dark/Light mode | ✅ | Semua halaman, tersimpan |
| Opsional: Profil user (fake login) | ❌ | Tidak dibuat. Hanya ada menu profil berisi Riwayat, Bantuan, dan Reset Data Demo |

### 2.2 Fitur per kategori (soal 3.2)

| Requirement | Status | Bukti / keterangan |
|---|---|---|
| **A.** Input ID pelanggan + tombol Cek Tagihan | ✅ | Validasi 8–12 digit, Seminar alfanumerik |
| **A.** Hasil: nama, alamat/periode, nominal, denda, total | ✅ | PLN `123456789012` → total Rp252.500 |
| **A.** VA unik + instruksi per bank | ✅ | 16 digit dengan prefix bank, instruksi ATM/m-banking |
| **A.** QRIS + QR + countdown 5 menit | ✅ | QRCode.js. Timer tetap akurat setelah refresh, ada status kedaluwarsa dan buat ulang |
| **A.** Teller + kode unik + lokasi | ✅ | `FPK-####-XXXXX` + 3 lokasi dummy |
| **A.** Bayar → spinner "Memproses pembayaran..." → modal sukses + struk → localStorage | ✅ | Latensi 800–1500 ms (terukur di tes) |
| **B.** Input NIM 12 digit, tabel ≥6–8 cicilan (No/Deskripsi/Jumlah/Status/Checkbox) | ✅ | 8 cicilan per NIM, 4 NIM contoh |
| **B.** Multi-pilih + total otomatis, pilih semua yang belum lunas | ✅ | Cicilan 4+5 → Rp1.502.500 |
| **B.** Kode tagihan `986248962486438` → Tagihan UTS, Semester 20252, Belum Lunas | ✅ | Menjadi Lunas setelah dibayar |
| **B.** Progres pembayaran | ✅ | 3/8 → 5/8 (62,5%), sisa Rp2.250.000 |
| **C.** Grid 6 provider | ✅ | Logo berupa monogram (lihat keterbatasan) |
| **C.** Validasi nomor HP + deteksi operator dari prefix | ✅ | 10–13 digit, diawali 08 |
| **C.** Nominal pilihan + custom, paket data | ✅ | 5 nominal + bebas Rp10.000–Rp1.000.000, 3 paket per operator |
| **C.** Preview + metode pembayaran sama dengan A | ✅ | |

### 2.3 Fitur umum (soal 3.3)

| Requirement | Status |
|---|---|
| Responsive (desktop, tablet, mobile) | ✅ Diuji 1440 / 768 / 390 px |
| Validasi real-time & saat submit | ✅ |
| Konten dinamis (DOM manipulation) | ✅ |
| State tersimpan di localStorage | ✅ Riwayat, status lunas, checkout, tema, saldo tersembunyi |
| Toast, loading, modal | ✅ |
| Riwayat + filter | ✅ Cari, bulan, layanan, metode, status, paginasi |
| Cetak struk | ✅ CSS cetak khusus area struk, ditambah PDF jsPDF |

### 2.4 Teknologi, data, dan edge case (soal 4–6)

| Requirement | Status |
|---|---|
| HTML5, CSS3 (Grid/Flex/variables), Vanilla JS ES6+, localStorage, tanpa backend | ✅ |
| qrcode.js & jsPDF via CDN (nilai tambah) | ✅ Dengan SRI + fallback lokal |
| Data dummy ≥5 PLN, ≥3 PDAM, ≥3 Internet, ≥3 NIM × 6–8 cicilan, mapping prefix | ✅ 6 PLN, 3 PDAM, 3 Internet, 3 Seminar, 4 NIM × 8, 3 kode tagihan, 6 operator |
| Simulasi API dengan `setTimeout` 800–1500 ms | ✅ |
| Edge case: NIM tidak terdaftar | ✅ |
| Edge case: bayar tagihan yang sudah lunas | ✅ Ditolak di halaman cek, checkout, dan saat commit |
| Edge case: nomor HP tidak valid | ✅ |
| Edge case: bayar tanpa memilih metode | ✅ |
| Edge case: clear history | ✅ Status lunas tetap |
| Accessibility (ARIA, semantic HTML, keyboard) | ✅ Skip link, label, aria-live, aria-invalid, fokus modal, navigasi panah |

### 2.5 Deliverables (soal 7)

| Deliverable | Status |
|---|---|
| Folder/ZIP source code | ✅ `FikriPay-UAS-Final.zip` |
| README: nama, deskripsi, cara menjalankan, fitur, screenshot desktop & mobile | ✅ `README.md` |
| README: link demo | ➖ Tidak di-deploy. README menyatakannya dengan jujur, tanpa link palsu |
| Video tutorial YouTube ≤5 menit | ⏳ **Belum.** Direkam dan diunggah sendiri oleh mahasiswa. Panduan: `docs/VIDEO_TUTORIAL_CHECKLIST.md` |

### 2.6 Posisi terhadap rubrik

| Aspek | Bobot | Kondisi |
|---|---|---|
| Fungsionalitas fitur | 35% | Semua fitur wajib A, B, C dan 3 metode pembayaran berjalan end-to-end dan teruji otomatis |
| Kualitas UI/UX | 25% | Mengikuti referensi desain, responsif 360–1440 px, dua tema, umpan balik loading/toast/modal/empty state |
| Kualitas kode JS | 20% | Modular, komentar per modul, validasi ketat, commit atomik + idempotensi, sanitasi output |
| Kreativitas & extra | 10% | Dark mode, PDF jsPDF, statistik/grafik, salin kode, QR kedaluwarsa, fallback offline, Bantuan/FAQ |
| Dokumentasi & presentasi | 10% | README lengkap + screenshot aktual, manual test, checklist video. **Video belum direkam** |

---

## 3. Hasil Pengujian Aktual

Pengujian otomatis dijalankan pada **18 Desember 2026** dengan Google Chrome terpasang (headless, `puppeteer-core`). Aplikasi dibuka langsung dari `file:///…/index.html`, sama seperti pengguna. Skrip pengujian ada di workspace pengembangan, folder `tests/`. Folder itu tidak disertakan di ZIP pengumpulan karena bukan bagian aplikasi.

### 3.1 Ringkasan

| Suite | Cakupan | Total | PASS | FAIL | NOT RUN |
|---|---|---|---|---|---|
| Regresi Tahap 1 | Navigasi, validasi semua form, kalkulasi, riwayat, tema, responsif, keyboard, edge case | 117 | 117 | 0 | 0 |
| Skenario Tahap 2 | 7 skenario: PLN/VA, SPP/QRIS, Pulsa/Teller, PDAM/Internet/Seminar/Kode/Paket Data, kedaluwarsa/refresh/klik ganda/batal/ganti metode/gagal simpan, riwayat/grafik/cetak/PDF/hapus, 12 halaman × 3 lebar × 2 tema | 179 | 179 | 0 | 0 |
| Offline | Semua CDN diblokir: fallback font, ikon, QR, dan PDF lokal | 8 | 8 | 0 | 0 |
| **Smoke test final** | Lihat 3.2 | 28 | 28 | 0 | 0 |
| **Jumlah (workspace)** | | **332** | **332** | **0** | **0** |
| **Smoke test — hasil ekstrak ZIP final** | Sama dengan 3.2, pada folder hasil ekstrak `FikriPay-UAS-Final.zip` | 28 | 28 | 0 | 0 |
| **Offline — hasil ekstrak ZIP final** | Membuktikan `assets/vendor/` ikut di ZIP dan berfungsi | 8 | 8 | 0 | 0 |
| **Skenario Tahap 2 — hasil ekstrak ZIP final** | Seluruh skenario 1–7 pada hasil ekstrak | 179 | 179 | 0 | 0 |

### 3.2 Smoke test final

| # | Pemeriksaan | Hasil |
|---|---|---|
| 1 | `index.html` terbuka langsung dari `file://`, Beranda tampil | PASS |
| 2–6 | 5 menu utama di navbar (Bayar Tagihan, Biaya Kuliah, Pulsa, Riwayat, Beranda) membuka halaman yang benar dan menandai menu aktif | PASS |
| 7–9 | PLN `123456789012` via **VA BCA**: nomor VA 16 digit berprefiks 39001, modal sukses, struk Rp252.500 | PASS |
| 10–12 | SPP NIM `231011401029` cicilan 4 & 5 via **QRIS**: QR dari QRCode.js, countdown 05:00, struk Rp1.502.500 | PASS |
| 13–15 | Pulsa Telkomsel `081234567890` Rp50.000 via **Teller**: kode `FPK…` unik, struk Rp51.500 | PASS |
| 16–17 | Setelah reload: riwayat +3 transaksi, status lunas PLN + SPP 4 & 5 tersimpan | PASS |
| 18–20 | PLN tampil Lunas dan tidak bisa dibayar lagi, progres SPP 5 dari 8 (62,5%), riwayat memuat transaksi baru | PASS |
| 21–22 | **Cetak Struk** memanggil dialog cetak, mode cetak hanya menampilkan area struk | PASS |
| 23 | **Unduh PDF** menghasilkan file PDF valid (`%PDF`, ±8 KB) | PASS |
| 24–25 | Tema awal terang, toggle ke **dark mode** tersimpan setelah reload | PASS |
| 26 | **Mobile 390 px + dark mode**: 7 halaman tanpa overflow horizontal | PASS |
| 27 | Menu mobile (☰) terbuka dan navigasi berfungsi | PASS |
| 28 | **Tidak ada error JavaScript**, error console, atau resource gagal dimuat | PASS |

### 3.3 Bug yang ditemukan pada Tahap 3

Tidak ada bug aplikasi yang ditemukan. Dua kegagalan awal smoke test ternyata masalah skrip tes, dan keduanya sudah diperbaiki:
- **Kode VA terbaca kosong.** Kode dibaca sebelum elemen selesai dirender, jadi skrip kini menunggu elemen tersebut.
- **Tes dark mode gagal.** Tema awal mengikuti pengaturan gelap OS. Ini memang perilaku yang dirancang, sehingga skrip tes kini mengatur preferensi warna OS ke terang secara eksplisit.

### 3.4 Uji manual

Langkah uji manual lengkap ada di `docs/MANUAL_TEST.md`, berisi 64 langkah dengan data input dan expected result. Kolom hasil diisi penguji. Hasil uji manual tidak dicantumkan di sini karena belum dijalankan oleh manusia.

---

## 4. Checklist Fitur

### 4.1 Fitur wajib

- [x] SPA 5 menu utama + navbar aktif + menu mobile
- [x] Tagihan PLN / PDAM / Internet / Seminar: validasi, cek, detail, total, tidak terdaftar, lunas
- [x] Virtual Account unik per bank + instruksi
- [x] QRIS: kode QR + countdown 5 menit + kedaluwarsa
- [x] Teller/Kasir: kode unik + lokasi
- [x] Bayar Sekarang → spinner "Memproses pembayaran..." → modal sukses → struk
- [x] Transaksi tersimpan di localStorage, status Lunas tersimpan
- [x] Biaya Kuliah: NIM 12 digit, 8 cicilan, multi-pilih, total otomatis, progres
- [x] Kode tagihan 15 digit (contoh `986248962486438`)
- [x] Pulsa & Paket Data: 6 operator, deteksi prefix, validasi, nominal + custom, paket, preview
- [x] Responsive desktop/tablet/mobile
- [x] Validasi real-time & submit, toast, loading, modal
- [x] Riwayat + filter + hapus riwayat
- [x] Cetak struk
- [x] Edge case: NIM tidak terdaftar, bayar yang sudah lunas, HP tidak valid, tanpa metode, clear history
- [x] Accessibility dasar (semantic HTML, ARIA, keyboard)
- [x] README.md
- [ ] **Video YouTube ≤5 menit** (manual, oleh mahasiswa)

### 4.2 Fitur tambahan

- [x] Dark/Light mode tersimpan (mengikuti OS bila belum dipilih)
- [x] Unduh struk PDF (jsPDF) + fallback "Cetak / Simpan sebagai PDF"
- [x] Statistik: grafik pengeluaran 6 bulan + kartu ringkasan
- [x] Bantuan/FAQ, syarat & ketentuan, kebijakan privasi, daftar data uji
- [x] Tombol salin nomor VA / kode pembayaran
- [x] Timer QRIS tetap akurat setelah refresh + buat kode baru
- [x] Ganti metode & batalkan pembayaran
- [x] Pencegahan transaksi ganda + validasi ulang + commit atomik dengan rollback
- [x] Fallback offline (font, ikon, QR, PDF dari salinan lokal)
- [x] Saldo simulasi dengan sembunyikan/tampilkan, carousel promo, Pembayaran Cepat di Beranda
- [x] Reset Data Demo
- [x] Sinkronisasi antar-tab (riwayat/status lunas)
- [ ] Halaman Profil (fake login): tidak dibuat
- [ ] Deploy GitHub Pages/Netlify: tidak dilakukan

---

## 5. Keterbatasan Aplikasi

- **Simulasi:** tidak ada integrasi bank, QRIS, PLN, operator, atau kampus. Kode QR sengaja tidak memakai format QRIS (EMV) asli.
- **Data lokal per browser:** data tersimpan di `localStorage` milik browser dan perangkat tersebut. Membuka `index.html` di browser atau folder lain akan memulai data dari awal.
- **Logo operator** berupa monogram berwarna, bukan logo resmi, karena tidak ada aset logo berlisensi.
- **Tampilan offline:** font Plus Jakarta Sans dan ikon Material Symbols membutuhkan internet. Saat offline, tampilan memakai font sistem dan glyph pengganti, sehingga sedikit berbeda.
- **Struk pulsa:** baris "Layanan" dan "Produk" berisi informasi yang hampir sama (misalnya "Pulsa Telkomsel Rp50.000" dan "Pulsa Rp50.000"). Ini masalah kosmetik.
- Tidak ada halaman profil/login dan tidak ada link demo online.

## 6. Pengujian yang Belum Dilakukan (NOT RUN)

| Pengujian | Alasan / yang sudah diverifikasi sebagai gantinya |
|---|---|
| Cetak ke printer fisik & dialog cetak asli | Diverifikasi lewat emulasi media cetak dan PDF cetak Chrome (`docs/screenshots/tahap-2/struk-print-preview-chrome.pdf`) |
| Isi clipboard setelah tombol Salin | Hanya label "Tersalin" dan toast yang diverifikasi. Lakukan uji manual V-02 |
| Browser selain Chrome (Edge, Firefox, Safari) & perangkat HP fisik | Hanya Chrome desktop dengan emulasi lebar 390/768 px |
| Pembaca layar (NVDA/TalkBack) | Atribut ARIA diperiksa secara kode dan tes, tetapi belum dicoba dengan pembaca layar |
| Sinkronisasi antar-tab (`storage` event) | Sudah diimplementasikan, belum diuji otomatis |
| Mode localStorage diblokir total (fallback memori) | Diuji pada Tahap 1, tidak diulang pada Tahap 2–3 |
| QRIS kedaluwarsa dengan menunggu 5 menit sungguhan | Diuji dengan memajukan waktu kedaluwarsa di storage. Logika sama karena berbasis `expiresAt` |
| Uji manual oleh manusia (`MANUAL_TEST.md`) | Belum dijalankan. Disarankan dilakukan sekali sebelum merekam video |

---

## 7. Status Kesiapan Pengumpulan

| Item | Status |
|---|---|
| Source code dapat dijalankan dari hasil ekstrak ZIP | ✅ Terverifikasi pada hasil ekstrak: smoke test 28/28, offline 8/8, skenario Tahap 2 179/179 |
| README.md lengkap + screenshot aktual | ✅ |
| Dokumentasi (laporan akhir, uji manual, checklist video) | ✅ |
| Video YouTube ≤5 menit | ⏳ **Belum.** Wajib direkam dan diunggah mahasiswa, lalu link ditambahkan ke README / form pengumpulan |

**Kesimpulan:** seluruh fitur wajib aplikasi sudah terpenuhi dan teruji. Paket kode dan dokumentasi **siap dikumpulkan**. Pengumpulan UAS baru **lengkap** setelah video tutorial direkam, diunggah ke YouTube, dan link-nya dicantumkan.
