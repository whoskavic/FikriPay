# Checklist Video Tutorial FikriPay (maks. 5 menit)

Dokumen ini berisi urutan demonstrasi yang disarankan. Total waktu yang dianggarkan **4:45**, sehingga ada cadangan 15 detik. Naskah narasi bebas, disesuaikan dengan gaya masing-masing.

## Persiapan sebelum merekam

- [ ] Chrome, jendela ±1440 px, zoom 100%. Tutup tab lain dan notifikasi.
- [ ] Buka `index.html` (klik dua kali). Pastikan internet aktif agar font dan ikon tampil lengkap.
- [ ] Menu profil **Fikri** → **Reset Data Demo** → **Reset Data**. Tema awal: **terang**.
- [ ] Siapkan data berikut di catatan:

  | Data | Nilai |
  |---|---|
  | ID PLN | `123456789012` |
  | NIM | `231011401029` |
  | Nomor HP | `081234567890` |
  | Kode tagihan | `986248962486438` |

- [ ] DevTools (F12) siap dibuka untuk menampilkan tampilan mobile. Tab Console sebaiknya kosong dari error.
- [ ] Perekam layar menangkap audio mikrofon. Resolusi minimal 1080p.

## Urutan demonstrasi

| # | Waktu | Segmen | Yang ditunjukkan | ✓ |
|---|---|---|---|---|
| 1 | 0:00–0:20 | **Pembuka** | Identitas (nama, NIM, kelas), nama aplikasi FikriPay, dan penegasan bahwa semua transaksi adalah simulasi. Tunjukkan bahwa aplikasi dibuka langsung dari `index.html` (alamat `file://`) | ☐ |
| 2 | 0:20–0:45 | **Beranda** | Saldo simulasi (klik ikon mata), geser carousel promo, 8 ikon layanan, tab Pembayaran Cepat, Transaksi Terakhir, grafik Pengeluaran Bulanan. Klik 5 menu navbar secara singkat | ☐ |
| 3 | 0:45–1:40 | **Tagihan PLN + Virtual Account** | Bayar Tagihan → Listrik PLN. Ketik `1234` lalu tunjukkan error validasi. Isi `123456789012` → Cek Tagihan (spinner) → detail, total Rp252.500. Lanjutkan → klik Bayar Sekarang tanpa metode (ditolak). Pilih VA **BCA** + centang → Bayar Sekarang. Tunjukkan nomor VA 16 digit, tombol **Salin**, hitung mundur. Klik **Simulasikan Pembayaran Berhasil** (spinner "Memproses pembayaran...") → modal **Pembayaran Berhasil** → Lihat Struk | ☐ |
| 4 | 1:40–2:40 | **Biaya Kuliah + QRIS** | Biaya Kuliah → NIM `231011401029`. Tunjukkan 8 cicilan, cicilan 1–3 Lunas (nonaktif), progres 3 dari 8. Centang cicilan 4 & 5 → total Rp1.502.500. Checkout → **QRIS** → kode QR simulasi + hitung mundur **05:00**. Refresh (F5): timer tetap berjalan. Simulasikan bayar → kembali ke Biaya Kuliah: progres **5 dari 8 (62,5%)**, sisa Rp2.250.000. *(Opsional, 10 detik)* tab Kode Tagihan `986248962486438` → Tagihan UTS | ☐ |
| 5 | 2:40–3:25 | **Pulsa + Teller/Kasir** | Pulsa & Paket Data → `081234567890` → Telkomsel terdeteksi otomatis. Tunjukkan sekilas nomor tidak valid `0712345678`. Pilih Rp50.000 → total Rp51.500 → **Teller/Kasir** → kode `FPK-…` + lokasi kasir → Simulasikan bayar → struk | ☐ |
| 6 | 3:25–4:30 | **Riwayat, struk, PDF, statistik, dark mode, responsif** | Riwayat: 3 transaksi baru di atas, filter metode **QRIS**, pencarian, kartu total, dan grafik. Lihat Detail → struk → **Unduh PDF** (buka file sekilas) → **Cetak Struk** (tunjukkan print preview hanya berisi struk, lalu batalkan). Cek ulang PLN `123456789012`: kini **Lunas**. Klik ikon bulan → **mode gelap**. DevTools → device toolbar 390 px: menu ☰, kartu cicilan SPP / riwayat versi mobile | ☐ |
| 7 | 4:30–4:45 | **Penutup** | Ringkasan teknologi (HTML5, CSS3, JavaScript vanilla, localStorage, QRCode.js, jsPDF), bahwa aplikasi berjalan tanpa server, dan ucapan terima kasih | ☐ |

## Opsional (bila waktu tersisa)

- [ ] QRIS kedaluwarsa → tombol **Buat Kode QR Baru**. Perlu menunggu 5 menit, jadi lebih praktis direkam terpisah lalu dipotong.
- [ ] **Hapus Riwayat** → status PLN tetap Lunas.
- [ ] Halaman Bantuan → Data Uji.

## Setelah merekam

- [ ] Durasi video **≤ 5:00**.
- [ ] Suara jelas, kursor dan teks terbaca, tidak ada data pribadi lain yang tampil (tab browser, notifikasi).
- [ ] Unggah ke YouTube (Publik atau Tidak Publik sesuai ketentuan dosen) dengan judul, misalnya *"FikriPay — UAS Pemrograman Web — M. Fikri Avishena Parinduri (231011401029)"*.
- [ ] Salin link YouTube ke bagian **Video Tutorial** di `README.md` (ganti teks "belum tersedia").
- [ ] Bila link ditambahkan setelah ZIP dibuat, buat ulang ZIP atau cantumkan link di form pengumpulan.
