/* Number and money formatting: one formatter (fmtNum / fmtMoney in index.html) driven by LANG. Loads the real functions. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadFin } from './fin-extract.mjs';

const F = loadFin();
const { setLang, fmtNum, fmtMoney, parseAmount, finPh } = F;
let n = 0;
const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAIL', name); throw e; } finally { setLang('en'); } };

t('en integers and decimals', () => {
  setLang('en');
  assert.equal(fmtNum(1824), '1,824');
  assert.equal(fmtNum(68.4, 1), '68.4');
  assert.equal(fmtNum(8000), '8,000');
  assert.equal(fmtNum(1000), '1,000');
  assert.equal(fmtNum(NaN), '0');
});
t('es integers and decimals', () => {
  setLang('es');
  assert.equal(fmtNum(1824), '1.824');
  assert.equal(fmtNum(68.4, 1), '68,4');
  assert.equal(fmtNum(8000), '8.000');
  assert.equal(fmtNum(1000), '1.000');
});
t('explicit language argument wins over LANG', () => {
  setLang('en');
  assert.equal(fmtNum(2150, 0, true), '2.150');
  assert.equal(fmtNum(2150, 0, false), '2,150');
});
t('en money shows the currency code', () => {
  setLang('en');
  assert.equal(fmtMoney(4254600, 'COP'), 'COP 42,546');
  assert.equal(fmtMoney(123450, 'USD'), 'USD 1,234.50');
  assert.equal(fmtMoney(-123450, 'USD'), '-USD 1,234.50');
  assert.ok(!/\$/.test(fmtMoney(4254600, 'COP')), 'no dollar sign on COP');
});
t('es money follows the locale symbol convention', () => {
  setLang('es');
  assert.equal(fmtMoney(4254600, 'COP'), '$ 42.546');
  assert.equal(fmtMoney(123450, 'USD'), 'US$ 1.234,50');
});
t('parseAmount reads both separator styles and round trips fmtMoney', () => {
  assert.equal(parseAmount('42.546', 'COP'), 4254600);
  assert.equal(parseAmount('42,546', 'COP'), 4254600);
  assert.equal(parseAmount('1,234.50', 'USD'), 123450);
  assert.equal(parseAmount('1.234,50', 'USD'), 123450);
  for (const lang of ['en', 'es']) for (const [m, c] of [[4254600, 'COP'], [123450, 'USD'], [-99900, 'COP'], [5, 'USD'], [0, 'USD']]) {
    setLang(lang);
    assert.equal(parseAmount(fmtMoney(m, c), c), m, lang + ' ' + c + ' ' + m);
    assert.equal(parseAmount(fmtMoney(m, c).replace(/^(-?)(?:US\$|\$|COP|USD) /, '$1'), c), m, lang + ' bare ' + c + ' ' + m);
  }
});
t('placeholders come from the formatter', () => {
  setLang('en');
  assert.equal(finPh('COP', 1250), '1,250,000');
  assert.equal(finPh('USD', 1250), '1,250.00');
  assert.equal(finPh('COP', 50), '50,000');
  setLang('es');
  assert.equal(finPh('COP', 1250), '1.250.000');
  assert.equal(finPh('USD', 50), '50,00');
});
t('no hardcoded dot-thousand examples left in the English source', () => {
  for (const file of ['index.html', 'gymapp.html']) {
    let src = fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    const i = src.indexOf('const D={');
    if (i > 0) src = src.slice(0, i); // before the Spanish dictionary
    src = src.replace(/\/\*[\s\S]*?\*\//g, '');
    const bad = src.match(/(?:placeholder="|['"`>])\d{1,3}(?:\.\d{3})+(?:,\d+)?['"`<]/g);
    assert.equal(bad, null, file + ' has hardcoded dot-thousand figures: ' + bad);
  }
});
t('no bare en-US toLocaleString number formatting', () => {
  for (const file of ['index.html', 'gymapp.html']) {
    const src = fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    assert.ok(!/\.toLocaleString\('en-US'\)/.test(src), file + ' formats numbers with toLocaleString(en-US)');
  }
});
console.log('number-format: ' + n + ' passed');
