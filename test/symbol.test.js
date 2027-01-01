'use strict';
// O símbolo não pode se cruzar sobre si mesmo em nenhum ponto da passagem F ↔ play.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const fonte = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'brand', 'symbol.js'), 'utf8').replace(/^export /gm, '');
const getShapes = new Function(`${fonte}\nreturn getShapes;`)();

const lado = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
function cruzamentos(P) {
  let n = 0;
  for (let i = 0; i < P.length; i++) {
    for (let j = i + 2; j < P.length; j++) {
      if (i === 0 && j === P.length - 1) continue;
      const [a, b, c, d] = [P[i], P[i + 1], P[j], P[(j + 1) % P.length]];
      if (lado(a, b, c) * lado(a, b, d) < 0 && lado(c, d, a) * lado(c, d, b) < 0) n++;
    }
  }
  return n;
}

test('nenhuma forma se cruza durante a transformação (incluindo o excesso da mola)', () => {
  getShapes().forEach(({ rest, play }, forma) => {
    for (let e = -0.05; e <= 1.0501; e += 0.025) {
      const P = rest.map((p, k) => [p[0] + (play[k][0] - p[0]) * e, p[1] + (play[k][1] - p[1]) * e]);
      assert.equal(cruzamentos(P), 0, `forma ${forma}, passagem ${e.toFixed(3)}`);
    }
  });
});
