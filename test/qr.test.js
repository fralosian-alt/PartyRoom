'use strict';
// O resultado esperado foi conferido com um decodificador de QR (OpenCV) ao ser gravado.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const fonte = (f) => fs.readFileSync(path.join(__dirname, '..', 'public', 'js', f), 'utf8')
  .replace(/^import .*$/m, '').replace(/^export default .*$/m, '').replace(/^export /m, '');
const qrSvg = new Function(`'use strict';\n${fonte('vendor/qrcode-generator.js')}${fonte('core/qr.js')}\nreturn qrSvg;`)();
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

test('o QR Code de um endereço conhecido é o conferido', () => {
  assert.equal(sha(qrSvg('https://example.com/sala/XQJMR')), '85c5a7a724c2e24917080e91f8107e348eb4fe21e7ae49e57328d30eff1339f2');
});

test('cada sala gera um QR Code diferente e repetível', () => {
  const a = qrSvg('https://example.com/sala/ABCDE');
  assert.equal(a, qrSvg('https://example.com/sala/ABCDE'));
  assert.notEqual(a, qrSvg('https://example.com/sala/ABCDF'));
  assert.match(a, /^<svg viewBox="-4 -4 \d+ \d+"/);
});
