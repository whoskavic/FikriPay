# Laporan Tahap 2 — FikriPay

**Proyek:** FikriPay, "Semua Pembayaran, Satu Solusi" (UAS Pemrograman Web, Universitas Pamulang)
**Mahasiswa:** M. Fikri Avishena Parinduri, NIM 231011401029, kelas 07TPLE016
**Tanggal:** 18 Desember 2026
**Status:** Tahap 2 selesai dan menunggu review. Tahap 3 belum dikerjakan.

> Semua pembayaran, nomor VA, QR, kode kasir, saldo, nama, dan nominal adalah **simulasi akademik**. Payload QR sengaja tidak memakai format EMV QRIS asli sehingga tidak dapat dibayar sungguhan.

---

## 1. Ringkasan implementasi

Tahap 2 menyambungkan kerangka Tahap 1 menjadi alur pembayaran lengkap:

**pilih tagihan/produk → checkout → instruksi (VA / QRIS / Teller) → simulasi bayar → modal sukses → struk (cetak/PDF) → riwayat, status lunas, progres SPP, dan grafik yang ikut berubah.**

Struktur Tahap 1 dipertahankan: SPA hash, namespace `window.FP`, script non-module dengan `defer`, design system, dan semua validasi. Logika baru ditaruh di dua modul terpisah:

- **`js/payment.js`** (mesin pembayaran):
  - **Sesi pembayaran per checkout.** Saat instruksi dibuka, dibuat nomor/kode unik dan **ID transaksi yang dipesan di awal** (kunci idempotensi), lalu disimpan di `fp_checkout.payment`.
  - **Kode unik:**
    - VA = prefix bank (BCA 39001, BNI 98808, Mandiri 89508, BRI 26215) + nomor urut 5 digit + 6 digit acak, total 16 digit.
    - Kasir = `FPK` + urut 4 + 5 karakter acak tanpa karakter ambigu.
    - QRIS = referensi `QRS…`.
    - Keunikan dijamin oleh nomor urut tersimpan (`fp_code_seq`) dan dicek terhadap seluruh riwayat. Bagian acak memakai `crypto.getRandomValues`.
  - **Batas waktu berbasis `expiresAt` tersimpan:** QRIS 5 menit, VA dan kasir 24 jam. Countdown dihitung ulang dari jam sistem setiap 0,5 detik, sehingga **tetap akurat setelah refresh**. Sesi yang dimanipulasi (misalnya `expiresAt` diperpanjang) ditolak dan dibuat ulang.
  - **Konfirmasi `process()`:**
    1. Promise in-flight per checkout, jadi klik ganda/tiga kali atau panggilan paralel menghasilkan satu proses.
    2. Validasi awal: sesi, kedaluwarsa, dan tagihan masih belum lunas.
    3. Latensi 800–1500 ms.
    4. **Validasi ulang** checkout dan status tagihan.
    5. Commit, lalu checkout dihapus.
- **`FP.storage.commitTransaction`** (commit atomik): riwayat ditulis lebih dulu, baru status lunas. Bila penulisan kedua gagal, riwayat **dikembalikan (rollback)**. Commit bersifat idempoten: ID yang sudah ada tidak ditulis dua kali. Penanda lunas hanya ditulis setelah sukses.
- **`js/pdf.js`:** struk A5 dibuat dengan jsPDF memakai API teks (bukan screenshot). Isinya kepala bermerek, status, rincian, nomor VA/kode, total, dan catatan simulasi di setiap halaman.
- **Pustaka pihak ketiga:**
  - QRCode.js 1.0.0 dan jsPDF 2.5.1 dimuat dari cdnjs dengan **SRI (sha384)**.
  - Bila CDN gagal, **salinan lokal `assets/vendor/`** (MIT, isinya identik) dimuat otomatis lewat `FP.utils.ensureLib`.
  - Bila keduanya gagal: QR diganti pola SVG bertanda simulasi, dan PDF diganti dialog "Cetak / Simpan sebagai PDF".

---

## 2. File yang dibuat dan diubah

### Dibuat

| File | Isi |
|---|---|
| `js/payment.js` | Sesi pembayaran, kode unik, kedaluwarsa, proses bayar anti-duplikasi, validasi ulang, commit |
| `js/pdf.js` | Unduh struk PDF (jsPDF) + deteksi ketersediaan pustaka |
| `assets/vendor/qrcode.min.js`, `assets/vendor/jspdf.umd.min.js` | Salinan lokal pustaka (fallback offline) |
| `assets/vendor/LICENSES.md` | Sumber, versi, dan lisensi MIT pustaka vendor |
| `tests/lib.js`, `tests/tahap1.e2e.js`, `tests/tahap2.e2e.js`, `tests/offline.e2e.js`, `tests/screenshots.js` | Skrip pengujian yang dapat dijalankan ulang |
| `tests/package.json`, `tests/README.md` | Cara menjalankan pengujian |
| `tests/results/*.json` | Hasil pengujian terakhir per suite |
| `docs/TAHAP_2_REPORT.md` | Laporan ini |
| `docs/screenshots/tahap-2/` | 33 PNG + 2 PDF contoh |

### Diubah

| File | Perubahan |
|---|---|
| `index.html` | Script CDN QRCode.js & jsPDF (SRI + crossorigin), modul `payment.js` & `pdf.js` |
| `js/views/checkout.js` | **Instruksi** ditulis ulang: VA/QRIS/Teller nyata, salin, countdown, kedaluwarsa + buat kode baru, proses bayar, batal. **Struk:** modal sukses, stepper selesai, baris nomor VA/kode, Unduh PDF + fallback. **Checkout:** arahkan ke struk bila sesi sudah selesai |
| `js/storage.js` | `commitTransaction` (atomik + rollback), `nextTxId`, nomor urut kode, reset demo ikut menghapus nomor urut |
| `js/checkout-state.js` | Ganti metode/bank membatalkan sesi kode lama |
| `js/ui.js` | Toast `carry` + `pruneToasts`, glyph fallback ikon (`data-fb`) untuk semua ikon termasuk layanan beranda |
| `js/utils.js` | `ensureLib`/`loadScript`, `copyText` (Clipboard API + fallback), `formatDuration`, `percentText` |
| `js/app.js` | Toast lama dibersihkan saat pindah halaman; sinkronisasi antar-tab (`storage` event) untuk Beranda/Riwayat/Struk |
| `js/views/tuition.js` | Label "Pilih semua yang belum lunas" untuk tampilan kartu mobile |
| `js/views/history.js` | Pencarian juga mencocokkan nomor VA/kode pembayaran |
| `js/views/help.js` | FAQ batas waktu pembayaran & cara menyimpan struk PDF |
| `css/styles.css` | Komponen kode + salin, QR + overlay kedaluwarsa, modal sukses, kartu cicilan SPP ≤600 px, toast mobile di atas, cetak |

Kode aplikasi kini sekitar 4.470 baris (Tahap 1: ±3.730), ditambah ±940 baris pengujian.

---

## 3. Fitur yang selesai

### A. Payment processing

| # | Requirement | Status | Implementasi |
|---|---|---|---|
| A1 | VA unik per bank | ✅ | 16 digit, prefix sesuai bank, dikelompokkan 4 digit |
| A1 | QRIS + QR simulasi + countdown 5 menit | ✅ | QRCode.js, label "KODE QR SIMULASI" |
| A1 | Teller/Kasir + kode unik | ✅ | `FPK-0001-ABCDE` + 3 lokasi kasir dummy |
| A2 | Salin nomor VA & kode pembayaran | ✅ | Clipboard API, fallback `execCommand`; label "Tersalin" + toast; bila gagal, kode ditampilkan untuk disalin manual |
| A3 | Countdown akurat setelah refresh | ✅ | Diuji: 05:00 → refresh setelah 2,6 detik → 04:57 |
| A4 | Kedaluwarsa | ✅ | Badge "Kedaluwarsa", 00:00, QR diburamkan + overlay, tombol bayar nonaktif, notice + "Buat Kode QR Baru" |
| A4 | Pembatalan | ✅ | Dialog konfirmasi, checkout dihapus, kembali ke halaman asal, toast tetap tampil |
| A4 | Ganti metode | ✅ | Metode/bank berbeda → kode lama batal; metode sama → sesi dipertahankan |
| A4 | Checkout tidak valid | ✅ | Tagihan dilunasi di tab lain, checkout palsu, atau tidak ada checkout → empty state berisi alasan |
| A5 | Simulasikan Pembayaran Berhasil + spinner 800–1500 ms | ✅ | Teks "Memproses pembayaran...", tombol lain dikunci |
| A6 | Cegah double click & transaksi ganda | ✅ | Kunci in-flight + ID transaksi yang dipesan + commit idempoten |
| A7 | Validasi ulang sebelum simpan | ✅ | `FP.checkout.current()` dibangun ulang dari `data.js` + status lunas setelah latensi |

### B. Transaction management

| # | Requirement | Status |
|---|---|---|
| B1 | Simpan transaksi berhasil ke localStorage | ✅ ID `FKP-YYYYMMDD-NNNN`, waktu, layanan, rincian, metode, bank, kode bayar, status |
| B2 | Status Lunas untuk PLN/PDAM/Internet/Seminar/kode kuliah/cicilan SPP | ✅ |
| B3 | Tagihan lunas tidak bisa dibayar lagi | ✅ Di halaman cek, `checkout.create`, dan saat commit |
| B4 | Konsisten saat penyimpanan gagal | ✅ Diuji dengan memaksa `setItem` gagal untuk masing-masing key: tidak ada perubahan, pesan error tampil, coba lagi berhasil |
| B5 | Progress SPP otomatis | ✅ 3/8 (37,5%) → 5/8 (62,5%), sisa Rp2.250.000 |
| B6 | Riwayat, transaksi terakhir, total pengeluaran, grafik otomatis | ✅ Semua dihitung dari transaksi tersimpan; total bulan ini Rp381.000 → Rp633.500 setelah bayar PLN |
| B7 | Hapus riwayat tidak mengubah status lunas | ✅ |
| B8 | Semua state tersimpan setelah refresh | ✅ Checkout, sesi kode, timer, riwayat, status lunas, tema |

### C. Receipt

| # | Requirement | Status |
|---|---|---|
| C1 | Modal konfirmasi pembayaran sukses | ✅ Total, ID, layanan, metode, waktu WIB; fokus di dalam modal; pilihan "Lihat Struk" / "Kembali ke Beranda" |
| C2 | Struk dari transaksi baru | ✅ Ditambah stepper "Selesai" dan baris nomor VA/kode/referensi QRIS |
| C3 | Unduh PDF (jsPDF) | ✅ `Struk-FikriPay-<ID>.pdf`, A5 — lihat `docs/screenshots/tahap-2/struk-contoh-jspdf.pdf` |
| C4 | Cetak hanya area struk | ✅ Diverifikasi dengan media print — lihat `desktop-17-print-preview-struk.png` dan `struk-print-preview-chrome.pdf` |
| C5 | Struk dapat dibuka dari riwayat | ✅ |
| C6 | Fallback bila jsPDF gagal | ✅ Salinan lokal → bila juga gagal, dialog "Cetak / Simpan PDF" (`window.print()`) |

### D. UI/UX (temuan review Tahap 1)

| Temuan | Status | Perbaikan |
|---|---|---|
| Toast terbawa ke halaman berikutnya / menutup konten mobile | ✅ | Semua toast lama dibersihkan saat pindah halaman. Toast yang dipicu tepat sebelum navigasi (batal, reset demo, error validasi ulang) ditandai `carry` sehingga bertahan **satu** kali pindah. Di ≤767 px toast tampil di atas, di bawah header |
| Tabel cicilan SPP harus digeser di mobile | ✅ | ≤600 px: setiap cicilan menjadi kartu (deskripsi + nominal + badge status), checkbox "Pilih semua yang belum lunas" berlabel, tanpa scroll horizontal |
| Ikon layanan beranda kosong saat CDN gagal | ✅ | Setiap ikon punya glyph pengganti (`data-fb`), misalnya ⚡ 💧 📶 🎫 🎓 📱 🧾 — diuji offline |
| Logo provider | ⚠️ Tetap monogram | Tidak ada aset logo operator yang lisensinya sah untuk dipakai (referensi Stitch pun tidak menyertakannya). Logo merek dagang tidak diunduh; monogram berwarna khas operator dipertahankan |
| Verifikasi print preview | ✅ | Media print diemulasikan, PDF hasil cetak Chrome disimpan |
| Konsistensi dark mode | ✅ | Semua halaman baru dicek dalam dua tema. QR sengaja tetap berlatar putih agar kontras saat dipindai |

---

## 4. Hasil testing

Semua suite dijalankan pada 18-12-2026 lewat Chrome yang terpasang (headless, `puppeteer-core`) dengan membuka `file:///…/index.html`. Skrip ada di `tests/`, hasil JSON di `tests/results/`.

| Suite | Total | PASS | FAIL | NOT RUN |
|---|---|---|---|---|
| `tahap1.e2e.js` — regresi Tahap 1 | 117 | **117** | 0 | 0 |
| `tahap2.e2e.js` — skenario 1–7 | 179 | **179** | 0 | 0 |
| `offline.e2e.js` — semua CDN diblokir | 8 | **8** | 0 | 0 |
| **Jumlah** | **304** | **304** | **0** | **0** |

### Rincian skenario Tahap 2

| Skenario | Yang diverifikasi | Hasil |
|---|---|---|
| **1. PLN 123456789012 via VA BCA** | Total Rp252.500; VA 16 digit prefix 39001; countdown 24 jam; salin; nomor VA sama setelah refresh; spinner "Memproses pembayaran..." dengan durasi terukur 800–1500 ms; modal sukses dengan fokus di dalamnya; ID `FKP-…`; struk; `bill:pln:123456789012` lunas; riwayat 11; checkout dihapus; tagihan tidak bisa dibayar lagi; transaksi terakhir & total bulanan +Rp252.500 | PASS (27 cek) |
| **2. SPP 4 & 5 via QRIS** | Total Rp1.502.500; QR dari QRCode.js; tanda SIMULASI; 05:00 → 04:57 setelah refresh; kode QR sama; struk; **5 dari 8 / 62,5%**; **sisa Rp2.250.000**; cicilan 4 & 5 disabled; pilih semua = 3 (Rp2.252.500); bayar ulang cicilan 4 ditolak | PASS (14 cek) |
| **3. Pulsa Telkomsel 081234567890 Rp50.000 via Teller** | Total **Rp51.500**; kode `FPK####XXXXX`; tampilan `FPK-####-XXXXX`; 3 lokasi; salin; struk "Pulsa Telkomsel Rp50.000" | PASS (6 cek) |
| **4. PDAM, Internet, Seminar, Kode, Paket Data** | PDAM 11223344 via VA BNI Rp127.500; Internet 1122334455 via QRIS Rp352.500; Seminar SEM2026WEB01 via Teller Rp152.500; Kode UTS via VA Mandiri Rp352.500; Paket Data Telkomsel 15 GB via VA BRI Rp86.500; semua status lunas; prefix VA sesuai 4 bank; 8 kode & semua ID unik | PASS (10 cek) |
| **5. Kasus tepi** | QRIS kedaluwarsa saat dibuka & setelah refresh; proses paksa ditolak; buat QR baru; manipulasi `expiresAt` ditolak; ganti metode (sesi sama dipertahankan / berbeda dibatalkan); refresh saat memproses tidak menyimpan apa pun; klik 3× + 2 panggilan paralel → 1 transaksi; batal (dialog, kembali, toast, tetap belum lunas); tagihan dilunasi "di tab lain" ditolak saat commit; checkout palsu untuk tagihan lunas ditolak; instruksi tanpa checkout; **gagal simpan `fp_paid_status` / `fp_transactions` → rollback**, lalu berhasil sekali | PASS (25 cek) |
| **6. Riwayat, grafik, cetak, PDF, persistensi** | Jumlah & urutan riwayat; filter metode/layanan; cari kode kasir; kartu total = jumlah transaksi; grafik memuat bulan ini; buka struk dari riwayat; `window.print()`; print CSS hanya struk; print preview PDF; unduh PDF (`%PDF`, 9 KB); hapus riwayat (lunas & progres SPP tetap); refresh tanpa seed ulang; transaksi baru setelah hapus; **fallback jsPDF diblokir → dialog cetak**; **fallback QR SVG**; toast lama hilang saat pindah halaman | PASS (32 cek) |
| **7. Responsif & tema** | 12 rute (beranda, tagihan, kuliah, kode, pulsa, data, checkout, pembayaran, struk, riwayat, bantuan, 404) × 1440/768/390 × terang/gelap → tanpa overflow horizontal, tema benar, konten tampil (72 cek); kartu SPP mobile tanpa geser & status terlihat; label pilih semua; posisi toast mobile; tanpa error console | PASS (76 cek) |
| **Offline** | App tampil; `.icons-fallback`; 8 glyph ikon layanan; font sistem; QR & PDF dari `assets/vendor`; bayar QRIS berhasil; tanpa error JS | PASS (8 cek) |

### NOT RUN / di luar cakupan otomatis

Tidak dihitung pada tabel di atas, dan tidak diklaim lulus:

- Dialog printer sungguhan dan hasil kertas. Yang diverifikasi adalah CSS cetak lewat emulasi media print dan PDF cetak Chrome.
- Isi clipboard tidak dibaca kembali; yang diverifikasi hanya jalur sukses (toast dan label).
- Browser selain Chrome (Firefox, Safari, Edge), perangkat fisik, dan pembaca layar.
- Sinkronisasi antar-tab lewat `storage` event (sudah diimplementasikan, belum diuji otomatis).
- Mode localStorage diblokir total (fallback memori dari Tahap 1) belum diuji ulang di Tahap 2.

---

## 5. Bug yang ditemukan dan perbaikannya

| # | Bug | Perbaikan |
|---|---|---|
| 1 | *(Tahap 1)* Toast error validasi ulang di Checkout langsung hilang karena `FP.app.render()` dijalankan sinkron dan menghapus toast error | Toast `carry` yang bertahan satu kali pindah halaman |
| 2 | *(Temuan review)* Toast sukses terbawa ke halaman lain dan menutupi kode VA di mobile | `pruneToasts` di router + toast mobile di atas |
| 3 | *(Temuan review)* Kolom status tabel SPP terpotong di 390 px | Tampilan kartu ≤600 px |
| 4 | *(Temuan review)* Ikon layanan kosong saat offline | Glyph pengganti untuk semua ikon |
| 5 | QRIS fallback awalnya diuji dengan tagihan yang sudah dibayar di skenario sebelumnya (kesalahan tes, bukan aplikasi) | Data uji diganti PDAM 5566778899 |
| 6 | Tes responsif: `page.goto` yang hanya mengubah hash tidak memuat ulang dokumen, sehingga tema terang tidak diterapkan (36 FAIL palsu) | Reload setiap kali tema berganti; hasil 72/72 |
| 7 | Tes offline: `document.fonts.check()` bernilai true bila tidak ada font yang perlu dimuat (FAIL palsu) | Cek font face berstatus `loaded` |
| 8 | Helper tes `go()` tidak me-render ulang bila hash sama | Panggil `FP.app.render()` bila hash tidak berubah |

Tidak ada kegagalan aplikasi yang tersisa pada run final.

---

## 6. Kesesuaian dengan requirement UAS (`requirements/soal.txt`)

| Requirement soal | Status |
|---|---|
| 4–5 section SPA (Beranda, Tagihan, Kuliah, Pulsa, Riwayat) | ✅ + Checkout, Instruksi, Struk, Bantuan, 404 |
| A. Form tagihan, validasi 8–12 digit / alfanumerik Seminar, hasil cek lengkap | ✅ |
| A. **3 metode**: VA unik + instruksi bank, QRIS + countdown 5 menit, Teller + kode + lokasi | ✅ |
| A. Bayar Sekarang, spinner "Memproses pembayaran...", modal konfirmasi + struk, simpan ke localStorage | ✅ |
| B. NIM 12 digit, ≥6–8 cicilan, kolom No/Deskripsi/Jumlah/Status/Checkbox, multi-pilih, total otomatis | ✅ |
| B. Kode tagihan (986248962486438 Tagihan UTS 20252 Belum Lunas) | ✅ dan berubah menjadi Lunas setelah dibayar |
| C. Grid 6 provider, validasi HP, nominal + custom, paket data, preview, metode sama dengan A | ✅ (logo berupa monogram, lihat bagian D) |
| 3.3 Responsive, validasi real-time/submit, konten dinamis, state localStorage, toast, loading, modal, riwayat + filter, print struk | ✅ |
| 4.1 HTML5/CSS3/Vanilla JS + qrcode.js, jsPDF via CDN (nilai tambah) | ✅ (+ fallback lokal) |
| 4.2 Data dummy (≥5 PLN, ≥3 PDAM, ≥3 Internet, ≥3 NIM × 6–8, mapping prefix) | ✅ |
| Edge case: NIM tidak terdaftar, bayar tagihan lunas, HP tidak valid, bayar tanpa metode, clear history | ✅ Semua diuji otomatis |
| Opsional: Bantuan/FAQ, dark mode | ✅ (halaman profil tidak dibuat) |
| Chart.js / statistik pengeluaran (nilai tambah) | ✅ Statistik dengan grafik CSS dari data aktual (tanpa Chart.js) |
| **README.md** (nama, deskripsi, cara jalan, fitur, screenshot, link demo) | ❌ Tahap 3 |
| **Video YouTube ≤5 menit** | ❌ Direkam dan diunggah sendiri oleh mahasiswa |

### Posisi terhadap rubrik

| Aspek | Bobot | Kondisi setelah Tahap 2 |
|---|---|---|
| Fungsionalitas Fitur | 35% | Semua fitur wajib berjalan, termasuk alur Biaya Kuliah dan 3 metode pembayaran end-to-end |
| Kualitas UI/UX | 25% | Konsisten dengan referensi 05–07, loading/toast/modal/empty state, kedaluwarsa jelas, mobile diperbaiki, dua tema |
| Kualitas Kode JS | 20% | Modular (payment/pdf terpisah), commit atomik, idempotensi, validasi ulang, komentar per modul, 304 pemeriksaan otomatis |
| Kreativitas & Ekstra | 10% | Dark mode, PDF jsPDF, statistik, salin kode, QR, fallback offline, sinkronisasi antar-tab |
| Dokumentasi & Presentasi | 10% | Laporan Tahap 1–2 dan README pengujian. **README utama dan video belum ada** (Tahap 3) |

**Kesimpulan:** semua requirement fungsional wajib sudah terpenuhi dan teruji. Aplikasi **belum siap dikumpulkan**, karena README utama (deliverable wajib) dan video demo belum dibuat.

---

## 7. Yang belum selesai

- **README.md utama**, `docs/demo-script.md`, checklist pengujian PASS/FAIL/NOT RUN versi pengumpulan, dan ZIP pengumpulan final. Semuanya pekerjaan Tahap 3.
- **Video YouTube ≤5 menit:** harus direkam dan diunggah oleh mahasiswa.
- Logo operator resmi: tidak dipakai karena tidak ada aset berlisensi.
- Pengujian NOT RUN di bagian 4: printer fisik, isi clipboard, browser lain, pembaca layar, sinkronisasi antar-tab, mode tanpa localStorage.
- Opsional, tidak direncanakan: halaman profil (fake login) dan Chart.js (grafik CSS sudah memenuhi kebutuhan statistik).

---

## 8. Rekomendasi Tahap 3

1. **README.md:**
   - identitas mahasiswa, deskripsi, dan cara menjalankan (klik dua kali `index.html`);
   - fitur lengkap, teknologi, struktur folder, dan data uji;
   - penjelasan simulasi VA/QRIS/Teller, termasuk durasi 5 menit / 24 jam;
   - masalah dan resolusi;
   - screenshot dari `docs/screenshots/tahap-2/` (aplikasi aktual, bukan desain Stitch).
2. **`docs/demo-script.md` (≤5 menit):** intro → beranda → PLN via VA → SPP 4 & 5 via QRIS (tunjukkan progres 62,5%) → pulsa via Teller → riwayat/struk/PDF/grafik/dark mode/mobile → penutup.
3. **Checklist pengujian** yang merangkum 304 pemeriksaan + item NOT RUN, ditambah uji manual singkat: cetak ke printer/Simpan sebagai PDF lewat dialog asli, salin lalu tempel, dan Edge/Firefox.
4. **ZIP pengumpulan final** sesuai PROMPT Tahap 3: kecualikan `references/`, `requirements/`, `PROMPT.md`, `tests/output/`, `node_modules`, dan ZIP lama. Pertahankan `assets/vendor/` karena dibutuhkan untuk fallback offline. Ekstrak dan uji ulang hasil ZIP.
5. Opsional: deploy ke GitHub Pages hanya bila diminta, untuk tautan demo di README.
