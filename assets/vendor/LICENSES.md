# Pustaka pihak ketiga (salinan lokal)

Salinan lokal dipakai sebagai **fallback** bila CDN gagal dimuat (mis. offline saat membuka `index.html` dari `file://`).
Isi file identik dengan versi cdnjs yang dirujuk di `index.html` (diverifikasi dengan hash SRI sha384 yang sama).

| File | Pustaka | Versi | Sumber | Lisensi |
|---|---|---|---|---|
| `qrcode.min.js` | QRCode.js — Shim Sangmin (davidshimjs) | 1.0.0 | https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js | MIT |
| `jspdf.umd.min.js` | jsPDF — James Hall, yWorks GmbH, dkk. | 2.5.1 | https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js | MIT |

Kedua pustaka berlisensi MIT: boleh digunakan, disalin, dan didistribusikan dengan menyertakan pemberitahuan hak cipta
(pemberitahuan lisensi jsPDF tetap utuh di bagian atas file). Teks lisensi MIT lengkap: https://opensource.org/license/mit
