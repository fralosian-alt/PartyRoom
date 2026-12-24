'use strict';
// Carregado no servidor só pelo teste de protocolo: torna códigos, tokens e sorteios repetíveis.
const crypto = require('node:crypto');
let semente = 1;
crypto.randomInt = (max) => {
  semente = (semente * 48271) % 2147483647;
  return semente % max;
};
let n = 0;
crypto.randomBytes = (tam) => Buffer.alloc(tam, ++n);
