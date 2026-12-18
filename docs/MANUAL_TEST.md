# Panduan Uji Manual — FikriPay

Panduan ini dipakai untuk menguji fitur utama secara manual di browser.

**Persiapan:**
1. Buka `index.html` dengan Google Chrome (klik dua kali).
2. Mulai dari data awal: klik menu profil **Fikri** (kanan atas) → **Reset Data Demo** → **Reset Data**.
3. Untuk uji mobile, buka DevTools (F12) → *Toggle device toolbar* → lebar **390 px**.

**Catatan:**
- Semua data adalah contoh fiktif.
- Biaya admin: Rp2.500 (tagihan/kuliah) dan Rp1.500 (pulsa/paket data).
- Kolom **Hasil** diisi oleh penguji (PASS / FAIL / catatan). Hasil pengujian otomatis ada di [`FINAL_REPORT.md`](FINAL_REPORT.md).

---

## 1. Umum & Navigasi

| ID | Langkah | Data input | Expected result | Hasil |
|---|---|---|---|---|
| U-01 | Klik dua kali `index.html` | – | Beranda tampil dengan saldo simulasi Rp5.250.000. URL `file:///…/index.html#/beranda` | |
| U-02 | Klik menu **Beranda, Bayar Tagihan, Biaya Kuliah, Pulsa & Paket Data, Riwayat** di navbar satu per satu | – | Halaman sesuai menu tampil, menu aktif bergaris bawah, judul tab berubah | |
| U-03 | Klik ikon bulan di header, lalu refresh (F5) | – | Semua halaman berubah ke mode gelap dan tetap gelap setelah refresh. Klik ikon matahari untuk kembali | |
| U-04 | Lebar 390 px: klik ikon ☰ lalu pilih **Riwayat** | – | Menu mobile terbuka, pindah ke Riwayat, menu tertutup. Tidak ada scroll horizontal | |
| U-05 | Tekan Tab berulang dari awal halaman | – | Muncul link "Lewati ke konten utama". Fokus terlihat jelas pada setiap elemen | |
| U-06 | Buka `index.html#/tidak-ada` | – | Halaman "Halaman tidak ditemukan" dengan tombol kembali ke Beranda | |
| U-07 | Klik ikon mata pada kartu saldo | – | Saldo tersembunyi (`Rp•••••••`). Tetap tersembunyi setelah refresh | |

## 2. Tagihan Umum (PLN, PDAM, Internet, Seminar)

| ID | Langkah | Data input | Expected result | Hasil |
|---|---|---|---|---|
| T-01 | Bayar Tagihan → **Listrik PLN** → isi ID → **Cek Tagihan** | `123456789012` | Spinner ±1 detik, lalu detail: M. Fikri Avishena Parinduri, R1/1300 VA, tagihan Rp245.000, denda Rp5.000, admin Rp2.500, **total Rp252.500**, status Belum Lunas | |
| T-02 | Cek ID tidak terdaftar | `111111111111` | Pesan "tidak terdaftar". Tombol lanjut tidak muncul | |
| T-03 | Ketik ID terlalu pendek atau berisi huruf | `12345` / `12ab5678` | Error inline merah (huruf otomatis tersaring). Cek Tagihan tidak memproses | |
| T-04 | Cek tagihan yang sudah lunas | PLN `456789012345` | Status **Lunas**, pemberitahuan "sudah lunas", tidak ada tombol bayar | |
| T-05 | Kategori **PDAM** → cek | `11223344` | Total Rp127.500 | |
| T-06 | Kategori **Internet** → cek | `1122334455` | Total Rp352.500 | |
| T-07 | Kategori **Seminar/Event** → cek | `SEM2026WEB01` | Seminar Nasional Web Modern 2026, total Rp152.500 | |

## 3. Biaya Kuliah

| ID | Langkah | Data input | Expected result | Hasil |
|---|---|---|---|---|
| K-01 | Biaya Kuliah → tab **Berdasarkan NIM** → **Lihat Tagihan Semester** | `231011401029` | Identitas mahasiswa dan tabel 8 cicilan @Rp750.000. Cicilan 1–3 Lunas (checkbox nonaktif). Progres **3 dari 8 (37,5%)** | |
| K-02 | Centang cicilan **4** dan **5** | – | Rincian: subtotal Rp1.500.000, admin Rp2.500, **total Rp1.502.500** | |
| K-03 | Centang **pilih semua** | – | Hanya cicilan 4–8 tercentang (5 cicilan), total Rp3.752.500 | |
| K-04 | NIM tidak terdaftar | `999999999999` | Pesan NIM tidak terdaftar | |
| K-05 | NIM bukan 12 digit | `2310114` | Error inline "12 digit" | |
| K-06 | Tab **Kode Tagihan** → **Cek Kode Tagihan** | `986248962486438` | `986248962486438 \| Tagihan UTS \| Semester 20252 \| Belum Lunas`, total Rp352.500 | |
| K-07 | Kode tagihan lunas | `986248962486439` | Tagihan UAS berstatus Lunas, tidak bisa dibayar | |
| K-08 | Mobile 390 px, ulangi K-01 | `231011401029` | Cicilan tampil sebagai kartu (deskripsi, nominal, status), tanpa geser horizontal | |

## 4. Pulsa & Paket Data

| ID | Langkah | Data input | Expected result | Hasil |
|---|---|---|---|---|
| P-01 | Pulsa & Paket Data → isi nomor HP | `081234567890` | "Nomor Telkomsel terdeteksi", kartu Telkomsel terpilih otomatis | |
| P-02 | Pilih nominal **Rp50.000** | – | Rincian: harga Rp50.000, admin Rp1.500, **total Rp51.500** | |
| P-03 | Nomor tidak valid | `0712345678` / `0812` | Error inline (harus diawali 08, 10–13 digit). Tombol lanjut nonaktif | |
| P-04 | Isi nomor XL, lalu klik kartu **Telkomsel** | `087812345678` | Peringatan operator tidak cocok + tombol "Gunakan XL Axiata" | |
| P-05 | Tab **Paket Data**, pilih paket | `081234567890`, Internet OMG! 15 GB | Total Rp86.500 | |
| P-06 | Nominal lain | `15000` / `15500` / `5000` | 15.000 diterima (total Rp16.500). 15.500 ditolak (harus kelipatan Rp1.000). 5.000 ditolak (minimal Rp10.000) | |

## 5. Checkout & Tiga Metode Pembayaran

| ID | Langkah | Data input | Expected result | Hasil |
|---|---|---|---|---|
| C-01 | Dari T-01 klik **Lanjutkan Pembayaran**, lalu langsung **Bayar Sekarang** | – | Ditolak: error "Pilih metode pembayaran" dan toast | |
| C-02 | Pilih **Virtual Account** tanpa bank → Bayar Sekarang | – | Ditolak: harus memilih bank | |
| C-03 | Pilih VA **BCA**, tanpa centang persetujuan → Bayar Sekarang | – | Ditolak: centang konfirmasi wajib | |
| V-01 | VA BCA + centang persetujuan → **Bayar Sekarang** | PLN `123456789012` | Instruksi VA: nomor 16 digit diawali `3900 1…`, total Rp252.500, hitung mundur ±23:59:xx, batas waktu WIB, langkah ATM/m-banking | |
| V-02 | Klik **Salin** di samping nomor VA, tempel (Ctrl+V) di Notepad | – | Label berubah "Tersalin", toast sukses. Teks yang ditempel = nomor VA tanpa spasi | |
| V-03 | Refresh halaman instruksi | – | Nomor VA **sama**, timer tidak kembali ke awal | |
| V-04 | Klik **Simulasikan Pembayaran Berhasil** | – | Tombol berisi spinner "Memproses pembayaran..." ±1 detik, lalu modal **Pembayaran Berhasil** dengan total Rp252.500 dan ID `FKP-…` | |
| V-05 | Klik **Lihat Struk** | – | Struk berstatus Berhasil, berisi nomor VA, rincian, dan total Rp252.500 | |
| V-06 | Ulangi T-01 | `123456789012` | Tagihan sekarang **Lunas**, tidak bisa dibayar lagi | |
| Q-01 | Bayar cicilan 4 & 5 (K-02) dengan **QRIS** | NIM `231011401029` | Kode QR "KODE QR SIMULASI", hitung mundur **05:00** berjalan, total Rp1.502.500 | |
| Q-02 | Tunggu ±10 detik lalu refresh | – | Kode QR sama, timer melanjutkan (misalnya 04:48), tidak kembali ke 05:00 | |
| Q-03 | Simulasikan Pembayaran Berhasil → buka lagi Biaya Kuliah NIM `231011401029` | – | Cicilan 4 & 5 Lunas, progres **5 dari 8 (62,5%)**, sisa **Rp2.250.000** | |
| Q-04 | Buat checkout QRIS baru, tunggu 5 menit | PDAM `5566778899` | Badge "Kedaluwarsa", timer 00:00, QR buram, tombol bayar nonaktif, muncul **Buat Kode QR Baru** | |
| Q-05 | Klik **Buat Kode QR Baru** | – | QR & referensi baru, timer kembali 05:00, bayar bisa dilanjutkan | |
| R-01 | Beli pulsa P-02 dengan **Teller/Kasir** | `081234567890` Rp50.000 | Kode seperti `FPK-0003-7KQ2M`, 3 lokasi kasir, total Rp51.500 | |
| R-02 | Salin kode → Simulasikan Pembayaran Berhasil | – | Modal sukses, struk "Pulsa Telkomsel Rp50.000", kode kasir tercantum | |
| X-01 | Di instruksi, klik **Simulasikan Pembayaran Berhasil** dua–tiga kali dengan cepat | Tagihan baru, mis. PDAM `11223344` | Hanya **1** transaksi tercatat di Riwayat | |
| X-02 | Di instruksi, klik **Batalkan Pembayaran** → Ya | – | Kembali ke halaman asal, toast "Pembayaran dibatalkan.", tagihan tetap Belum Lunas | |
| X-03 | Di instruksi VA BCA, klik **Ganti Metode** → pilih VA BNI → Bayar Sekarang | – | Nomor VA baru berprefiks `9880 8…` (kode BCA lama batal) | |
| X-04 | Buka `#/pembayaran` tanpa checkout aktif | – | Tampilan kosong "Belum ada transaksi untuk dibayar" dengan tombol menuju layanan | |

## 6. Struk, Cetak, PDF

| ID | Langkah | Data input | Expected result | Hasil |
|---|---|---|---|---|
| S-01 | Di struk, klik **Cetak Struk** | – | Dialog cetak Chrome terbuka. Preview **hanya berisi struk** (tanpa header, footer, tombol) | |
| S-02 | Di dialog cetak pilih *Simpan sebagai PDF* | – | File PDF berisi struk tersimpan | |
| S-03 | Klik **Unduh PDF** | – | File `Struk-FikriPay-FKP-….pdf` terunduh, berisi logo, status, rincian, kode bayar, total, catatan simulasi | |
| S-04 | Matikan internet (DevTools → Network → Offline), refresh, ulangi S-03 | – | PDF tetap terunduh (jsPDF dari `assets/vendor`). Ikon tampil sebagai glyph pengganti | |
| S-05 | Kertas fisik: cetak S-01 ke printer | – | Struk tercetak rapi pada satu halaman | |

## 7. Riwayat & Statistik

| ID | Langkah | Data input | Expected result | Hasil |
|---|---|---|---|---|
| H-01 | Buka **Riwayat** setelah transaksi di atas | – | Transaksi baru di urutan teratas. Kartu Total Pengeluaran dan grafik bulan Desember bertambah | |
| H-02 | Filter **Metode = QRIS**, lalu **Layanan = Biaya Kuliah** | – | Hanya transaksi yang sesuai. "Menampilkan … dari y transaksi" berubah. **Reset Filter** mengembalikan semua | |
| H-03 | Cari kode | ID transaksi / `FPK` / `123456789012` | Transaksi terkait ditemukan | |
| H-04 | Klik **Lihat Detail** pada salah satu baris | – | Struk transaksi tersebut terbuka (tanpa modal sukses) | |
| H-05 | Beranda | – | Transaksi Terakhir & Pengeluaran Bulanan memuat transaksi baru | |
| H-06 | Riwayat → **Hapus Riwayat** → Ya → refresh | – | Riwayat kosong ("Belum ada transaksi") dan tetap kosong setelah refresh | |
| H-07 | Setelah H-06 cek PLN `123456789012` & NIM `231011401029` | – | PLN tetap **Lunas**. Progres SPP tetap 5 dari 8 | |
| H-08 | Reset Data Demo | – | 10 transaksi contoh kembali, status lunas kembali ke data awal | |

## 8. Responsif & Tema

| ID | Langkah | Expected result | Hasil |
|---|---|---|---|
| D-01 | Lebar 1440, 768, 390 px untuk semua halaman | Tidak ada scroll horizontal. Layout menyesuaikan (grid → 1 kolom, tabel → kartu) | |
| D-02 | Mode gelap di Checkout, Instruksi QRIS, Struk, Riwayat | Teks terbaca, kontras cukup. Kotak QR tetap putih | |
| D-03 | Console DevTools (F12 → Console) selama seluruh uji | Tidak ada error merah | |
