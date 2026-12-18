/* =========================================================================
 * FikriPay — pdf.js
 * Unduh struk sebagai PDF menggunakan jsPDF (CDN di index.html, fallback
 * salinan lokal assets/vendor/jspdf.umd.min.js). Bila keduanya gagal,
 * pemanggil menawarkan Cetak → "Simpan sebagai PDF" (window.print()).
 * ========================================================================= */
window.FP = window.FP || {};

FP.pdf = (function () {
  'use strict';
  const U = FP.utils;
  const LOCAL = 'assets/vendor/jspdf.umd.min.js';

  /** Font standar PDF hanya mendukung Latin-1: ganti karakter di luar itu. */
  const latin = (s) => String(s == null ? '' : s)
    .replace(/[\u2013\u2014]/g, '-').replace(/\u2022/g, '-').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');

  const isReady = () => !!(window.jspdf && window.jspdf.jsPDF);
  const ensure = () => U.ensureLib(isReady, LOCAL);

  /** Bangun dokumen PDF struk (tanpa menyimpan). */
  function build(tx) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a5', orientation: 'portrait' });
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
    const M = 12, R = W - M;
    const BLUE = [37, 99, 235], TEXT = [15, 23, 42], MUTED = [100, 116, 139], BORDER = [226, 232, 240], GREEN = [21, 128, 61];
    let y = M;

    const ensureSpace = (h) => { if (y + h > H - 18) { doc.addPage(); y = M; } };
    const hr = (dashed) => {
      doc.setDrawColor(...BORDER); doc.setLineWidth(0.3);
      if (dashed && doc.setLineDashPattern) doc.setLineDashPattern([1.2, 1.2], 0);
      doc.line(M, y, R, y);
      if (dashed && doc.setLineDashPattern) doc.setLineDashPattern([], 0);
    };
    /** Baris label kiri / nilai kanan, nilai panjang dibungkus. */
    const row = (label, value, opts = {}) => {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(opts.size || 9);
      const lines = doc.splitTextToSize(latin(value), (R - M) * 0.6);
      ensureSpace(lines.length * 4.4 + 2);
      doc.setTextColor(...MUTED); doc.text(latin(label), M, y);
      doc.setFont('helvetica', opts.bold ? 'bold' : 'normal');
      doc.setTextColor(...(opts.color || TEXT));
      lines.forEach((ln, i) => doc.text(ln, R, y + i * 4.4, { align: 'right' }));
      y += lines.length * 4.4 + 2.4;
    };

    // Kepala: logo + judul dokumen
    doc.setFillColor(...BLUE); doc.roundedRect(M, y, 9, 9, 2, 2, 'F');
    doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text('F', M + 4.5, y + 6.2, { align: 'center' });
    doc.setTextColor(...BLUE); doc.setFontSize(15); doc.text('FikriPay', M + 12, y + 6.6);
    doc.setTextColor(...TEXT); doc.setFontSize(11); doc.text('Bukti Pembayaran', R, y + 3.8, { align: 'right' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...MUTED);
    doc.text('ID Transaksi: ' + latin(tx.id), R, y + 8.2, { align: 'right' });
    y += 14; hr(); y += 9;

    // Status & total
    doc.setTextColor(...GREEN); doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
    doc.text(tx.status === 'success' ? 'PEMBAYARAN BERHASIL' : latin(String(tx.status).toUpperCase()), W / 2, y, { align: 'center' });
    y += 8;
    doc.setTextColor(...TEXT); doc.setFontSize(20); doc.text(latin(U.rupiah(tx.total)), W / 2, y, { align: 'center' });
    y += 8; hr(); y += 7;

    // Rincian
    row('Tanggal', U.dateLong(tx.createdAt));
    row('Waktu', U.timeWib(tx.createdAt));
    row('Layanan', tx.title);
    tx.details.forEach((d) => row(d.label, d.value));
    row('Metode Pembayaran', FP.ui.methodLabel(tx));
    if (tx.paymentCode) row(tx.method === 'va' ? 'Nomor VA' : tx.method === 'teller' ? 'Kode Pembayaran' : 'Referensi QRIS', FP.payment.formatCode(tx.method, tx.paymentCode));
    row('Status', tx.status === 'success' ? 'Berhasil' : tx.status, { color: GREEN, bold: true });
    y += 1; hr(); y += 7;

    tx.items.forEach((i) => row(i.label, U.rupiah(i.amount)));
    row('Biaya Admin', U.rupiah(tx.admin));
    y += 1; hr(true); y += 8;
    ensureSpace(12);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(...TEXT); doc.text('Total Pembayaran', M, y);
    doc.setTextColor(...BLUE); doc.setFontSize(13); doc.text(latin(U.rupiah(tx.total)), R, y, { align: 'right' });
    y += 10;

    // Catatan simulasi di setiap halaman
    const pages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pages; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(...MUTED);
      doc.text('Bukti transaksi ini merupakan SIMULASI untuk keperluan akademik, bukan bukti pembayaran sah.', W / 2, H - 10, { align: 'center' });
      doc.text('FikriPay - Semua Pembayaran, Satu Solusi. Dicetak ' + latin(U.dateTimeShort(new Date())) + ' WIB', W / 2, H - 6.5, { align: 'center' });
    }
    doc.setProperties({ title: 'Struk ' + tx.id, subject: 'Bukti pembayaran simulasi FikriPay', creator: 'FikriPay (simulasi akademik)' });
    return doc;
  }

  /**
   * Unduh struk PDF.
   * @returns {Promise<{ok:boolean, reason?:string}>}
   */
  async function download(tx) {
    if (!(await ensure())) return { ok: false, reason: 'unavailable' };
    try {
      build(tx).save('Struk-FikriPay-' + tx.id + '.pdf');
      return { ok: true };
    } catch (e) {
      console.warn('PDF gagal dibuat', e);
      return { ok: false, reason: 'error' };
    }
  }

  return { download, build, ensure, isReady };
})();
