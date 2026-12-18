# Pengujian FikriPay

Pengujian end-to-end otomatis memakai **Chrome yang sudah terpasang** melalui `puppeteer-core`.
Aplikasi dibuka langsung dari `file:///.../index.html` (tanpa server), sama seperti pengguna.

## Menjalankan

```bash
cd tests
npm install                 # hanya puppeteer-core (tidak mengunduh browser)
npm test                    # tahap1 + tahap2 + offline + final-smoke
```

Atau satu per satu: `node tahap1.e2e.js`, `node tahap2.e2e.js`, `node offline.e2e.js`, `node final-smoke.e2e.js`.
Untuk menguji salinan lain (mis. hasil ekstrak ZIP final), set `APP_ROOT` ke folder yang berisi `index.html`:
`APP_ROOT="C:/temp/FikriPay" node final-smoke.e2e.js` (hasil ditulis ke `results/final-smoke-zip.json`).
Bila Chrome tidak ditemukan otomatis, set `CHROME_PATH`, misalnya
`CHROME_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe"`.

`tahap2.e2e.js` membutuhkan internet untuk CDN (font, ikon, QRCode.js, jsPDF); `offline.e2e.js`
sengaja memblokir semua request http(s) untuk menguji fallback.

> Setiap suite **menghapus localStorage** aplikasi (origin `file://`) di awal pengujian.

## Isi

| File | Cakupan |
|---|---|
| `lib.js` | Helper bersama: lokasi Chrome, pencatat PASS/FAIL/NOT RUN, helper halaman |
| `tahap1.e2e.js` | 117 pemeriksaan regresi Tahap 1 (navigasi, validasi, kalkulasi, riwayat, tema, responsif 1440/768/390, mobile, keyboard) |
| `tahap2.e2e.js` | Skenario 1–7 Tahap 2: PLN via VA BCA, SPP 4&5 via QRIS, pulsa via Teller, PDAM/Internet/Seminar/Kode/Paket Data, kedaluwarsa, refresh, klik ganda, batal, ganti metode, tagihan lunas, kegagalan penyimpanan (rollback), riwayat/grafik/hapus, cetak & print CSS, unduh PDF + fallback, 12 halaman × 3 lebar × 2 tema |
| `offline.e2e.js` | Semua CDN diblokir: fallback font & ikon (termasuk ikon layanan beranda), QR & PDF dari `assets/vendor` |
| `final-smoke.e2e.js` | Smoke test final (28 cek): 5 menu, VA/QRIS/Teller, status lunas & riwayat setelah reload, cetak, PDF, dark mode, mobile 390 px, error JS |
| `screenshots.js` | Screenshot alur pembayaran ke `docs/screenshots/<folder>/` (default `tahap-2`) |
| `screenshots-final.js` | Screenshot halaman utama untuk README ke `docs/screenshots/final/` |

## Keluaran

- `results/<suite>.json` — hasil terakhir tiap suite (status per pemeriksaan + waktu jalan).
- `output/` — artefak sementara (screenshot uji, PDF unduhan, print preview). Aman dihapus.
