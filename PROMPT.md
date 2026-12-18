# FikriPay — Instruksi Claude Code

## Konteks

Project individu UAS Pemrograman Web, Universitas Pamulang, Teknik Informatika.
Nama: M. Fikri Avishena Parinduri
NIM: 231011401029 (ganjil, prioritas desktop)
Kelas: 07TPLE016
Aplikasi: FikriPay, "Semua Pembayaran, Satu Solusi".
Tema: Royal Blue & White, Plus Jakarta Sans, marketplace pembayaran digital.
Semua data, pembayaran, saldo, QR, nomor VA dan kode kasir bersifat simulasi akademik.

## Cara menggunakan prompt

Buka folder yang berisi PROMPT.md di VS Code. Minta Claude Code mengerjakan Tahap 1, kemudian Tahap 2, kemudian Tahap 3. Review hasil tiap tahap. Jika deadline sangat dekat, jalankan ketiganya secara berurutan dalam satu sesi. Claude harus menulis langsung ke file proyek dan melaporkan hasil nyata.

## Sumber dan batasan (berlaku untuk semua tahap)

Baca requirements/soal.txt sebagai persyaratan utama, termasuk seluruh tabel rubrik. Dokumen asli juga tersedia di requirements/soal.docx. Baca references/DESIGN.md dan periksa code.html serta screen.png di DELAPAN folder referensi berikut:

| Folder | Halaman |
|---|---|
| 01-homepage | Beranda |
| 02-bills | Bayar Tagihan |
| 03-tuition | Biaya Kuliah |
| 04-topup | Pulsa & Paket Data |
| 05-checkout | Checkout |
| 06-payment | Instruksi Pembayaran |
| 07-receipt | Pembayaran Berhasil & Struk |
| 08-history | Riwayat Transaksi |

Gunakan ekspor Stitch sebagai acuan utama visual dan markup. Pertahankan palet, layout, kartu, ikon, tipografi, radius, hierarchy, spacing dan identitas visual. Seragamkan logo, navbar dan footer mengikuti 01-homepage. Ketika referensi berbeda dari soal atau berisi angka contoh yang tidak konsisten, ikuti soal dan hitung nilai dari state aplikasi. Jangan masukkan HTML statis atau logic contoh yang saling bertentangan sebagai delapan aplikasi terpisah. Jangan ubah file acuan.

Gunakan HTML5, CSS3 (Grid/Flexbox, CSS variables), Vanilla JavaScript ES6+, localStorage. Tailwind CDN sesuai export diperbolehkan, demikian juga Material Symbols, Chart.js, QRCode.js, jsPDF. Tidak perlu React, Vue, backend, database, build step atau API eksternal. Aplikasi harus dapat dibuka dengan double-click index.html (file://) pada Chrome, termasuk penggunaan relative paths dan script non-module dengan defer; hindari fetch data lokal. Siapkan fallback untuk resource CDN yang gagal, terutama cetak struk, font dan ikon. Jika ada aset eksternal yang dapat disimpan secara sah dan tersedia, gunakan salinan lokal; jangan buat aplikasi tergantung pada URL ilustrasi Stitch yang temporer.

Satu SPA-style with shared header, footer, main view, routing menggunakan hash atau state navigasi. Susun kode modular dan cukup sederhana untuk dijelaskan saat demo. Contoh struktur implementasi:
- index.html
- css/styles.css
- js/data.js, js/utils.js, js/storage.js, js/views.js, js/app.js (pisahkan payment/history jika diperlukan)
- assets/
- README.md
- docs/

Prioritaskan 1440px/desktop, container sekitar 1200px, tetapi responsif hingga 360px mobile dan tablet. Sediakan navigasi mobile nyata, keyboard navigation, semantic HTML, input label, status ARIA, fokus visible, modal accessible. Seluruh teks antarmuka berbahasa Indonesia. Sanitasi konten yang berasal dari input. Jangan gunakan alamat pribadi, nomor pelanggan riil atau akun bank asli. Tandai data NIM dan nominal sebagai contoh. Jangan publish/deploy tanpa permintaan.

## Tahap 1 — UI dan data layanan

Tujuan: gabungkan referensi ke proyek fungsional dengan navigasi, pencarian, pilihan produk serta state transaksi siap dikirim ke checkout.

1. Beranda (01)
   - Saldo simulasi Rp5.250.000 sebagai informasi, toggle visibilitas, promo carousel dan CTA berfungsi, 8 kategori layanan, tab pembayaran cepat yang benar-benar mengubah form dan meneruskan input. Navbar aktif sesuai view.
   - Benahi panah banner yang menutupi konten serta dropdown ganda. Gunakan layout/komponen 08-history untuk riwayat, termasuk tabel, filter dan keadaan kosong.
   - Dark/light mode untuk semua views, preferensi tersimpan.
2. Tagihan (02)
   - Empat kategori PLN pascabayar, PDAM, Internet, Seminar/Event. Siapkan data.js: ≥5 pelanggan PLN, ≥3 PDAM, ≥3 Internet, minimal 2 seminar. ID 123456789012 adalah contoh PLN dengan tagihan 245000, denda 5000, admin 2500, total 252500. Data bervariasi, termasuk satu contoh lunas.
   - Validasi real-time dan saat submit, 8–12 digit angka, seminar alfanumerik 8–12 karakter. Loading 800–1500ms, hasil hanya sesudah cek valid dan ditemukan, tampilkan nama, alamat/periode, nominal, denda, jatuh tempo, status dan total. Saat kategori/input berubah, hapus hasil lama. Status lunas tidak dapat dibayar lagi.
3. SPP (03)
   - Minimal tiga NIM valid (12 digit) masing-masing 6–8 cicilan, gunakan 8. Gunakan NIM contoh 231011401029, program Teknik Informatika, semester Ganjil 2026/2027, 3 lunas dari 8 cicilan @750000. Sisa 3750000. Jangan pilih cicilan secara otomatis saat pertama mengecek. Pilih 4 dan 5 menghasilkan subtotal 1500000, admin 2500 sekali, total 1502500. Checkbox yang lunas disabled, select-all hanya untuk belum lunas, progress, ringkasan dan batalkan pilihan dinamis. Jika tidak ada pilihan, tombol lanjut nonaktif.
   - Tab kode tagihan berfungsi untuk mencari pembayaran spesifik; contoh 986248962486438, Tagihan UTS, Semester 20252, Belum Lunas; nominal dummy, status, identitas dan detail. Tangani NIM/kode tidak terdaftar, reset hasil saat ganti mode/input.
4. Pulsa & Paket Data (04)
   - Logo/grid Telkomsel, XL, Indosat Ooredoo, Tri, Smartfren, AXIS. Deteksi prefix yang realistis dari data mapping, validasi 10–13 digit diawali 08 dan provider mismatch. Nominal Rp10.000, Rp25.000, Rp50.000, Rp100.000, Rp200.000; beberapa paket data per provider. Harga konsisten; contoh pulsa 50000, admin 1500, total 51500. Preview sebelum checkout mencakup nomor tujuan, operator, produk/nominal, harga dan total.

Siapkan satu objek checkout tervalidasi untuk semua kategori. Tahap 1 harus menyertakan struktur view checkout, instruksi dan struk berdasarkan 05–07; jika pembayaran belum terhubung, tampilkan status pengembangan secara wajar dan sambungkan pada Tahap 2. Pastikan UI tidak memiliki menu mati tanpa penjelasan. Uji fungsi navigasi, validasi, kalkulasi, mobile, dan kedua tema. Laporkan file yang dibuat, cara menjalankan, data demo dan pekerjaan tersisa. Berhenti untuk review jika diperintahkan menjalankan Tahap 1 saja.

## Tahap 2 — Pembayaran, persistensi dan riwayat

1. Checkout (05): ringkasan transaksi dari state (jangan hardcode jumlah/identitas), radio 3 metode, pilihan bank, checkbox konfirmasi. Tolak lanjut jika belum memilih metode atau detail tidak valid. Tombol kembali bekerja; perubahan detail membatalkan checkout lama.
2. Instruksi (06): buat VA simulasi unik (BCA, BNI, Mandiri, BRI), kode teller/kasir unik, tombol salin, panduan transfer atau lokasi kasir dummy. QRIS simulasi kode/placeholder jelas bertanda SIMULASI, timer 5 menit berdasarkan waktu berakhir, status expired dan pilihan ulang; pastikan tidak bisa diproses setelah kedaluwarsa. Satu metode ditentukan checkout. Semua metode mendukung konfirmasi pembayaran simulasi, cancel, loading spinner dengan teks "Memproses pembayaran..." selama 800–1500 ms.
3. Simpan transaksi dengan ID unik, tanggal, layanan, rincian, metode dan status, serta status tagihan/cicilan dalam localStorage. Cegah duplikasi klik, idempotensi per checkout, cek ulang tagihan sebelum commit; jangan menandai lunas sebelum sukses. Simulasikan metode pembayaran eksternal; saldo beranda tetap informasi saldo simulasi dengan label jelas, tidak dikurangi sebagai pembayaran wallet karena bukan salah satu metode. Jangan menampilkan klaim transfer uang sungguhan.
4. Struk (07): success view/konfirmasi, modal atau dialog sukses, ID, tanggal/waktu WIB, rincian, status, nominal dihitung ulang dari transaksi. Cetak menggunakan window.print() + print CSS hanya struk; unduh PDF via jsPDF atau print fallback berfungsi. Bisa buka ulang struk dari riwayat. Tombol kembali dan riwayat berfungsi.
5. Riwayat (08): data awal contoh yang konsisten dengan status tagihan atau kondisi kosong, filter search/tanggal/kategori/metode/status, reset, pagination apabila perlu. Ringkasan total/nominal/count, hapus riwayat dengan modal konfirmasi (hapus histori saja, tidak membuka kembali tagihan lunas). Jangan isi ulang seed history setelah clear & refresh. Grafik pengeluaran 6 bulan dan pemilih bulan pada halaman beranda dan riwayat dari transaksi aktual tersimpan (Chart.js atau canvas/CSS). Transaksi terbaru otomatis diperbarui. Persistensi tetap berlaku ketika refresh.
6. Validasi/feedback: error inline, toast success/error/info, loading, empty state, escape input pengguna, aksesibilitas dialog, fokus kembali. Seluruh tombol dan navigasi fungsional. Tangani localStorage yang unavailable atau data rusak dengan pesan yang jelas. Cek semua requirement wajib dulu, baru penyempurnaan estetika.

Uji end-to-end: PLN melalui VA (252500), SPP cicilan ke-4 dan ke-5 melalui QRIS (1502500), dan pulsa Telkomsel melalui teller (51500). Verifikasi histori, status, progress SPP, bukti, grafik, refresh dan expiry. Laporkan hasil nyata. Berhenti untuk review ketika diminta.

## Tahap 3 — Testing, review rubrik dan deliverables

1. Cocokkan dengan seluruh soal dan rubrik (35% fitur, 25% UI/UX, 20% JS, 10% kreativitas, 10% dokumentasi).
2. Uji Chrome dari file://. Jika tools memungkinkan, lakukan pengujian browser otomatis/manual pada 1440px, 768px, 390px, kedua tema, semua kategori dan metode pembayaran, input invalid, data tidak terdaftar, tagihan lunas, pilih semua, kode UTS, bayar tanpa metode, expiry, klik ganda, cancel, refresh, histori dan clear, grafik, cetak, PDF, menu keyboard. Periksa console error dan aset gagal dimuat, perbaiki. Jangan klaim yang tidak diuji. Apabila tidak punya browser, jalankan pengujian yang tersedia dan buat panduan pengujian manual spesifik.
3. Buat README.md dengan identitas mahasiswa, nama + deskripsi, cara menjalankan (cukup buka index.html), semua fitur, teknologi, struktur folder, data uji lengkap (ID/NIM/kode tagihan/nomor HP), simulasi VA/QRIS/Teller, masalah/resolusi, screenshot desktop & mobile dari aplikasi aktual, tautan demo jika sudah ada. Jangan menyebut screenshot desain sebagai screenshot aplikasi final. Jika screenshot tidak dapat diambil, jelaskan dengan tepat apa yang perlu diambil.
4. Buat docs/demo-script.md, skrip tutorial Bahasa Indonesia maksimum 5 menit: intro, beranda, PLN dan VA, SPP dan QRIS, pulsa dan teller, riwayat/struk/PDF/statistik/dark mode/responsivitas, penutup. Jangan membuat link YouTube palsu. Pengguna merekam lalu mengunggah sendiri.
5. Buat dokumen checklist pengujian dengan status PASS/FAIL/NOT RUN dan bukti sesuai hasil aktual.
6. Buat ZIP pengumpulan source code aplikasi yang bisa dijalankan setelah diekstrak, README, assets, docs dan screenshot aktual; kecualikan folder references, requirements, prompt, cache, konfigurasi editor, history Git, dependensi vendor yang tidak dipakai, dan ZIP lama. Jangan menghapus referensi. Periksa isi ZIP dan cara menjalankan. Opsional GitHub deployment hanya bila diminta.

Jangan menyatakan semua siap dikumpulkan jika masih ada requirement wajib gagal. Berikan ringkasan hasil dan hal manual tersisa, terutama perekaman video YouTube maks. 5 menit.
