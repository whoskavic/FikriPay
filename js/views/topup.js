/* =========================================================================
 * FikriPay — views/topup.js  (referensi 04-topup)
 * Pulsa & Paket Data: grid 6 operator, deteksi prefix otomatis dari mapping
 * data.js, validasi 10–13 digit diawali 08, deteksi operator tidak cocok,
 * nominal pulsa (+ nominal lain), paket data per operator, preview rincian.
 * ========================================================================= */
FP.views = FP.views || {};

FP.views.topup = (function () {
  'use strict';
  const D = FP.data, U = FP.utils, UI = FP.ui;
  const esc = U.escapeHtml, icon = UI.icon;

  function render(main, params) {
    const hand = FP.app.takeHandoff('topup');
    const state = {
      mode: params[0] === 'data' ? 'data' : 'pulsa',
      provider: null, source: null,          // source: 'auto' (dari nomor) | 'manual' (klik kartu)
      phone: '', nominal: null, custom: false, packageId: null
    };

    main.innerHTML = '<div class="view">' +
      UI.pageHead({ crumbs: [{ label: 'Beranda', href: '#/beranda' }, { label: 'Pulsa & Paket Data' }], title: 'Pulsa & Paket Data', desc: 'Isi pulsa dan paket internet untuk semua operator.' }) +
      '<div class="layout-2">' +
        '<section class="card" aria-labelledby="op-title">' +
          '<h2 class="card-title" id="op-title" style="margin-bottom:16px">Pilih Operator</h2>' +
          '<div class="choice-grid cols-3 op-grid" role="radiogroup" aria-label="Operator seluler" id="op-group">' + D.PROVIDERS.map((p) =>
            '<button type="button" class="choice op-card" role="radio" aria-checked="false" data-prov="' + p.key + '" tabindex="-1">' +
              '<span class="op-logo op-' + p.tone + '" aria-hidden="true">' + esc(p.logo) + '</span>' +
              '<span><span class="choice-title" style="display:block">' + esc(p.name) + '</span><span class="choice-sub" style="display:block">' + p.prefixes.slice(0, 3).join(' / ') + '</span></span>' +
              '<span class="check-mark">' + icon('check') + '</span></button>').join('') + '</div>' +
          '<hr class="card-sep">' +
          '<div class="field"><label for="phone">Nomor Handphone</label>' +
            '<div class="input-wrap">' + icon('smartphone') + '<input class="input" id="phone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="13" placeholder="Contoh: 081234567890" aria-describedby="phone-msg phone-hint"></div>' +
            '<div class="field-hints"><p class="field-msg" id="phone-msg" aria-live="polite"></p><p class="field-msg" id="phone-hint">Masukkan nomor handphone 10–13 digit yang diawali 08.</p></div>' +
            '<div id="mismatch"></div></div>' +
          '<div class="tabs" role="tablist" aria-label="Jenis produk" style="margin-top:20px">' +
            '<button type="button" class="tab" role="tab" id="tab-pulsa" data-mode="pulsa" aria-controls="product-panel">Pulsa</button>' +
            '<button type="button" class="tab" role="tab" id="tab-data" data-mode="data" aria-controls="product-panel">Paket Data</button></div>' +
          '<div id="product-panel" role="tabpanel" style="margin-top:20px"></div>' +
          '<p class="field-msg" id="product-msg" aria-live="polite" style="margin-top:8px"></p>' +
        '</section>' +
        '<aside class="card sticky-aside" aria-labelledby="pv-title">' +
          '<h2 class="card-title" id="pv-title" style="margin-bottom:12px">Rincian Pembelian</h2><div id="preview"></div>' +
        '</aside>' +
      '</div>' +
      '<section class="info-box" aria-labelledby="pinfo"><span class="info-ico">' + icon('info') + '</span><div>' +
        '<h3 id="pinfo">Informasi Pembelian</h3><ul>' +
        '<li>Pastikan nomor tujuan sudah benar; operator terdeteksi otomatis dari 4 digit awal.</li>' +
        '<li>Pulsa atau paket data dikirim setelah pembayaran berhasil (simulasi).</li>' +
        '<li>Biaya admin Rp1.500 per transaksi. Transaksi merupakan simulasi untuk keperluan akademik.</li></ul></div></section>' +
    '</div>';

    const phone = main.querySelector('#phone');
    const phoneMsg = main.querySelector('#phone-msg');
    const panel = main.querySelector('#product-panel');
    const prodMsg = main.querySelector('#product-msg');

    /* ---------------- Operator ---------------- */
    const detected = () => U.detectProvider(state.phone);
    const providerObj = (k) => D.PROVIDERS.find((p) => p.key === k) || null;
    const mismatch = () => { const d = detected(); return !!(d && state.provider && d.key !== state.provider); };

    function setProvider(key, source) {
      const changed = key !== state.provider;
      state.provider = key; state.source = key ? source : null;
      if (changed) state.packageId = null;
      main.querySelectorAll('[data-prov]').forEach((b) => {
        const on = b.dataset.prov === key;
        b.setAttribute('aria-checked', String(on));
        b.tabIndex = on || (!key && b === main.querySelector('[data-prov]')) ? 0 : -1;
      });
      if (changed && state.mode === 'data') drawProducts();
    }
    main.querySelectorAll('[data-prov]').forEach((b) => b.addEventListener('click', () => {
      setProvider(b.dataset.prov, 'manual');
      phoneFeedback();
      sync();
    }));
    main.querySelector('#op-group').addEventListener('keydown', (e) => {
      const keys = D.PROVIDERS.map((p) => p.key);
      const i = Math.max(0, keys.indexOf(state.provider));
      let n = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = keys[(i + 1) % keys.length];
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = keys[(i - 1 + keys.length) % keys.length];
      if (!n) return;
      e.preventDefault();
      setProvider(n, 'manual'); phoneFeedback(); sync();
      main.querySelector('[data-prov="' + n + '"]').focus();
    });

    /* ---------------- Nomor HP ---------------- */
    phone.addEventListener('input', () => {
      const clean = U.digitsOnly(phone.value).slice(0, 13);
      if (phone.value !== clean) phone.value = clean;
      state.phone = clean;
      const d = detected();
      // Ikuti deteksi otomatis kecuali pengguna memilih operator secara manual
      if (d && (state.source !== 'manual' || !state.provider)) setProvider(d.key, 'auto');
      if (!d && state.source === 'auto') setProvider(null, null);
      phoneFeedback();
      sync();
    });

    function phoneFeedback(onSubmit) {
      const v = state.phone, d = detected(), res = U.validatePhone(v);
      const mm = main.querySelector('#mismatch');
      mm.innerHTML = '';
      if (!v) { UI.setFieldState(phone, phoneMsg, onSubmit ? 'Nomor handphone wajib diisi.' : '', onSubmit ? 'error' : null); return false; }
      if (!v.startsWith('08') && v.length >= 2) { UI.setFieldState(phone, phoneMsg, 'Nomor harus diawali 08.', 'error'); return false; }
      if (v.length >= 4 && !d) { UI.setFieldState(phone, phoneMsg, 'Prefix ' + v.slice(0, 4) + ' tidak dikenali.', 'error'); return false; }
      if (mismatch()) {
        UI.setFieldState(phone, phoneMsg, 'Operator tidak cocok.', 'error');
        mm.innerHTML = '<div class="notice err" role="alert" style="margin-top:8px">' + icon('sync_problem') + '<div><strong>Nomor ini milik ' + esc(d.name) + '</strong>' +
          'Anda memilih ' + esc(providerObj(state.provider).name) + '. <button type="button" class="link-btn" id="use-detected">Gunakan ' + esc(d.name) + '</button></div></div>';
        mm.querySelector('#use-detected').addEventListener('click', () => { setProvider(d.key, 'auto'); phoneFeedback(); sync(); phone.focus(); });
        return false;
      }
      if (!res.ok) {
        const show = onSubmit || v.length > 13;
        UI.setFieldState(phone, phoneMsg, show ? res.error : (d ? icon('cell_tower') + ' ' : '') + (d ? d.name + ' • ' : '') + v.length + '/10–13 digit', show ? 'error' : null);
        if (!show && d) phoneMsg.innerHTML = icon('cell_tower') + '<span>' + esc(d.name) + ' • ' + v.length + '/10–13 digit</span>';
        return false;
      }
      UI.setFieldState(phone, phoneMsg, '', 'success');
      phoneMsg.innerHTML = icon('check_circle') + '<span>Nomor ' + esc(d.name) + ' terdeteksi</span>';
      return true;
    }

    /* ---------------- Produk ---------------- */
    function setMode(mode, focus) {
      state.mode = mode;
      main.querySelectorAll('[data-mode]').forEach((t) => {
        const on = t.dataset.mode === mode;
        t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus();
      });
      panel.setAttribute('aria-labelledby', 'tab-' + mode);
      prodMsg.textContent = ''; prodMsg.className = 'field-msg';
      drawProducts();
      sync();
      const h = mode === 'data' ? '#/pulsa/data' : '#/pulsa';
      if (location.hash !== h) history.replaceState(null, '', h);
    }
    main.querySelectorAll('[data-mode]').forEach((t) => t.addEventListener('click', () => setMode(t.dataset.mode)));
    main.querySelector('[role="tablist"]').addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); setMode(state.mode === 'pulsa' ? 'data' : 'pulsa', true); }
    });

    function drawProducts() {
      if (state.mode === 'pulsa') {
        panel.innerHTML = '<div class="choice-grid cols-3" role="radiogroup" aria-label="Nominal pulsa">' + D.PULSA_NOMINALS.map((n) =>
          '<button type="button" class="choice nominal-card" role="radio" data-nominal="' + n + '" aria-checked="' + (!state.custom && state.nominal === n) + '">' +
          '<span class="choice-title">Pulsa ' + U.rupiah(n) + '</span><span class="choice-sub">Bayar ' + U.rupiah(n + D.ADMIN_FEE.pulsa) + ' (termasuk admin)</span>' +
          '<span class="check-mark">' + icon('check') + '</span></button>').join('') + '</div>' +
          '<div class="custom-nominal"><div class="field"><label for="custom">Nominal lain (opsional)</label>' +
            '<div class="input-wrap">' + icon('payments') + '<input class="input" id="custom" type="text" inputmode="numeric" autocomplete="off" maxlength="9" placeholder="Rp10.000 – Rp1.000.000, kelipatan Rp1.000" aria-describedby="custom-msg" value="' + (state.custom && state.nominal ? state.nominal : '') + '"></div>' +
            '<p class="field-msg" id="custom-msg"></p></div></div>';
        panel.querySelectorAll('[data-nominal]').forEach((b) => b.addEventListener('click', () => {
          state.nominal = Number(b.dataset.nominal); state.custom = false;
          const c = panel.querySelector('#custom'); c.value = ''; UI.setFieldState(c, panel.querySelector('#custom-msg'), '', null);
          markNominal(); sync();
        }));
        const c = panel.querySelector('#custom'), cm = panel.querySelector('#custom-msg');
        c.addEventListener('input', () => {
          c.value = U.digitsOnly(c.value);
          const n = Number(c.value), C = D.PULSA_CUSTOM;
          if (!c.value) { if (state.custom) { state.nominal = null; state.custom = false; } UI.setFieldState(c, cm, '', null); }
          else if (n < C.min || n > C.max) { state.custom = true; state.nominal = null; UI.setFieldState(c, cm, 'Nominal harus antara ' + U.rupiah(C.min) + ' dan ' + U.rupiah(C.max) + '.', 'error'); }
          else if (n % C.step) { state.custom = true; state.nominal = null; UI.setFieldState(c, cm, 'Nominal harus kelipatan ' + U.rupiah(C.step) + '.', 'error'); }
          else { state.custom = true; state.nominal = n; UI.setFieldState(c, cm, 'Pulsa ' + U.rupiah(n) + ' dipilih.', 'success'); }
          markNominal(); sync();
        });
      } else {
        const prov = providerObj(state.provider);
        if (!prov) {
          panel.innerHTML = '<div class="placeholder">' + icon('signal_cellular_alt') + '<p>Masukkan nomor handphone atau pilih operator untuk melihat paket data.</p></div>';
          return;
        }
        const pk = D.DATA_PACKAGES[prov.key];
        panel.innerHTML = '<p class="muted small" style="margin-bottom:12px">Paket populer ' + esc(prov.name) + '</p>' +
          '<div class="choice-grid cols-3" role="radiogroup" aria-label="Paket data ' + esc(prov.name) + '">' + pk.map((p) =>
          '<button type="button" class="choice nominal-card" role="radio" data-pkg="' + p.id + '" aria-checked="' + (state.packageId === p.id) + '">' +
          '<span class="choice-title" style="font-size:16px;line-height:22px;padding-right:24px">' + esc(p.name) + '</span>' +
          '<span class="pkg-meta"><span class="badge badge-primary">' + esc(p.quota) + '</span><span class="badge badge-neutral">' + esc(p.validity) + '</span></span>' +
          '<span class="choice-sub" style="margin-top:6px">Harga ' + U.rupiah(p.price) + '</span>' +
          '<span class="check-mark">' + icon('check') + '</span></button>').join('') + '</div>';
        panel.querySelectorAll('[data-pkg]').forEach((b) => b.addEventListener('click', () => {
          state.packageId = b.dataset.pkg;
          panel.querySelectorAll('[data-pkg]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
          sync();
        }));
      }
    }
    function markNominal() {
      panel.querySelectorAll('[data-nominal]').forEach((b) => b.setAttribute('aria-checked', String(!state.custom && Number(b.dataset.nominal) === state.nominal)));
    }

    /* ---------------- Preview ---------------- */
    function product() {
      if (state.mode === 'pulsa') return state.nominal ? { label: 'Pulsa ' + U.rupiah(state.nominal), price: state.nominal, priceLabel: 'Harga Pulsa' } : null;
      const prov = providerObj(state.provider);
      const p = prov && (D.DATA_PACKAGES[prov.key] || []).find((x) => x.id === state.packageId);
      return p ? { label: p.name + ' (' + p.quota + ', ' + p.validity + ')', price: p.price, priceLabel: 'Harga Paket' } : null;
    }

    function sync() {
      const prov = providerObj(state.provider);
      const prod = product();
      const admin = state.mode === 'pulsa' ? D.ADMIN_FEE.pulsa : D.ADMIN_FEE.data;
      const t = U.sumTotal(prod ? [{ amount: prod.price }] : [], prod ? admin : 0);
      const dash = '<span class="faint">—</span>';
      main.querySelector('#preview').innerHTML =
        '<dl class="kv compact">' +
          '<div class="kv-row"><dt>Operator</dt><dd>' + (prov ? esc(prov.name) : dash) + '</dd></div>' +
          '<div class="kv-row"><dt>Nomor Tujuan</dt><dd>' + (state.phone ? esc(state.phone) : dash) + '</dd></div>' +
          '<div class="kv-row"><dt>Produk</dt><dd>' + (prod ? esc(prod.label) : dash) + '</dd></div>' +
          '<div class="kv-row"><dt>' + (prod ? prod.priceLabel : 'Harga') + '</dt><dd>' + (prod ? U.rupiah(prod.price) : dash) + '</dd></div>' +
          '<div class="kv-row"><dt>Biaya Admin</dt><dd>' + (prod ? U.rupiah(admin) : dash) + '</dd></div>' +
        '</dl>' +
        '<div class="total-row" style="margin-bottom:20px"><span class="k">Total Pembayaran</span><span class="v" aria-live="polite">' + U.rupiah(t.total) + '</span></div>' +
        '<button class="btn btn-primary btn-block" type="button" id="topup-go">Lanjutkan Pembayaran ' + icon('arrow_forward') + '</button>' +
        '<p class="sim-note">' + icon('verified_user') + 'Transaksi ini merupakan simulasi pembayaran.</p>';
      main.querySelector('#topup-go').addEventListener('click', proceed);
    }

    function proceed() {
      const phoneOk = phoneFeedback(true);
      const prod = product();
      if (!prod) {
        prodMsg.textContent = state.mode === 'pulsa' ? 'Pilih nominal pulsa atau isi nominal lain yang valid.' : 'Pilih salah satu paket data.';
        prodMsg.className = 'field-msg is-error';
      } else { prodMsg.textContent = ''; prodMsg.className = 'field-msg'; }
      if (!phoneOk || !prod) {
        UI.toast(!phoneOk ? 'Periksa kembali nomor handphone.' : prodMsg.textContent, 'error');
        (phoneOk ? panel.querySelector('[role="radio"]') : phone).focus();
        return;
      }
      const ref = state.mode === 'pulsa'
        ? { type: 'pulsa', phone: state.phone, provider: state.provider, nominal: state.nominal }
        : { type: 'data', phone: state.phone, provider: state.provider, packageId: state.packageId };
      const out = FP.checkout.create(ref);
      if (!out.ok) { UI.toast(out.error, 'error'); return; }
      FP.app.navigate('#/checkout');
    }

    /* ---------------- Init ---------------- */
    setProvider(null, null);
    if (hand) {
      if (hand.mode === 'data' || hand.mode === 'pulsa') state.mode = hand.mode;
      if (hand.nominal) { state.nominal = Number(hand.nominal); state.custom = false; }
      if (hand.packageId) state.packageId = hand.packageId;
      if (hand.phone) {
        phone.value = hand.phone; state.phone = U.digitsOnly(hand.phone);
        const d = detected(); if (d) { const pkg = state.packageId; setProvider(d.key, 'auto'); state.packageId = pkg; }
      }
    }
    setMode(state.mode);
    if (state.phone) phoneFeedback();
    return null;
  }

  return { nav: 'pulsa', title: 'Pulsa & Paket Data', render };
})();
