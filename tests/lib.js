/* Helper bersama untuk pengujian E2E FikriPay (Chrome headless via puppeteer-core, file://). */
'use strict';
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

// APP_ROOT (opsional) = folder lain berisi index.html, mis. hasil ekstrak ZIP final
const ROOT = process.env.APP_ROOT ? path.resolve(process.env.APP_ROOT) : path.resolve(__dirname, '..');
const URL = 'file:///' + ROOT.replace(/\\/g, '/') + '/index.html';
const OUT = path.join(__dirname, 'output');
const RESULTS = path.join(__dirname, 'results');

/** Lokasi Chrome: env CHROME_PATH atau lokasi default per OS. */
function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const candidates = {
    win32: ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'],
    darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'],
    linux: ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']
  }[process.platform] || [];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error('Chrome tidak ditemukan. Set CHROME_PATH ke lokasi chrome.');
  return found;
}

const launch = () => puppeteer.launch({ executablePath: chromePath(), headless: 'new', args: ['--allow-file-access-from-files'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Pencatat hasil PASS/FAIL + ringkasan JSON di tests/results/<nama>.json */
function reporter(name) {
  const results = [];
  return {
    results,
    check(label, cond, extra = '') { results.push({ status: cond ? 'PASS' : 'FAIL', label, extra: extra == null ? '' : String(extra) }); },
    notRun(label, why) { results.push({ status: 'NOT RUN', label, extra: why }); },
    finish() {
      results.forEach((r) => console.log(r.status, '-', r.label, r.extra ? '(' + r.extra + ')' : ''));
      const fail = results.filter((r) => r.status === 'FAIL').length;
      const notRun = results.filter((r) => r.status === 'NOT RUN').length;
      const pass = results.length - fail - notRun;
      console.log('\nTOTAL', results.length, 'PASS', pass, 'FAIL', fail, 'NOT RUN', notRun);
      fs.mkdirSync(RESULTS, { recursive: true });
      if (process.env.APP_ROOT && !/-zip$/.test(name)) name += '-zip'; // hasil uji salinan lain (mis. ekstrak ZIP)
      fs.writeFileSync(path.join(RESULTS, name + '.json'), JSON.stringify({ suite: name, ranAt: new Date().toISOString(), total: results.length, pass, fail, notRun, results }, null, 2));
      process.exitCode = fail ? 1 : 0;
    }
  };
}

/** Helper halaman. */
function helpers(page) {
  return {
    // Pindah halaman; bila hash sama, paksa render ulang (hashchange tidak terpicu)
    go: async (hash) => { await page.evaluate((h) => { if (location.hash === h) FP.app.render(); else location.hash = h; }, hash); await sleep(200); },
    text: (sel) => page.$eval(sel, (e) => e.textContent.trim()).catch(() => null),
    type: async (sel, val) => { await page.$eval(sel, (e) => { e.value = ''; }); await page.type(sel, val); },
    exists: async (sel) => !!(await page.$(sel)),
    storage: (key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key),
    waitHash: (re, timeout = 5000) => page.waitForFunction((src) => new RegExp(src).test(location.hash), { timeout }, re.source).then(() => true).catch(() => false)
  };
}

/** Kumpulkan error console, error halaman, dan request gagal. */
function collectErrors(page, ignore = []) {
  const errors = [];
  const skip = (s) => ignore.some((re) => re.test(s));
  page.on('console', (m) => { if (m.type() === 'error' && !skip(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  page.on('requestfailed', (r) => { const s = 'REQFAIL ' + r.url() + ' ' + (r.failure() && r.failure().errorText); if (!skip(s)) errors.push(s); });
  return errors;
}

module.exports = { ROOT, URL, OUT, launch, sleep, reporter, helpers, collectErrors };
