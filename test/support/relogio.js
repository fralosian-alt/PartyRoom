'use strict';
// Carregado com `node -r` apenas nos testes de limpeza de salas: permite adiantar
// Date.now() do servidor sem alterar server.js. Não usar em produção.
const real = Date.now;
let offset = 0;
Date.now = () => real() + offset;
process.on('message', (m) => {
  if (m && typeof m.adiantarMs === 'number') {
    offset += m.adiantarMs;
    process.send({ adiantado: offset });
  }
});
