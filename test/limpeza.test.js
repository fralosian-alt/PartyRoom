'use strict';
// Usa o relógio adiantável para não esperar 45 s nem 30 min.
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./support/harness');

let srv;
before(async () => (srv = await h.iniciarServidor({ relogio: true })));
after(async () => srv.parar());

const ciclo = () => new Promise((r) => setTimeout(r, 5500)); // a limpeza roda a cada 5 s

test('limpeza de desconectados e de salas abandonadas', async () => {
  const [a, b] = await h.sala(srv, 'Ana', 'Bia');
  const jogo = await h.sala(srv, 'Caio', 'Duda');
  const vazia = await h.sala(srv, 'Eva', 'Fabio');
  await h.iniciar(jogo[0]);
  await h.iniciar(vazia[0]);
  await b.fechar();
  await jogo[1].fechar();
  await vazia[0].fechar();
  await vazia[1].fechar();

  await srv.adiantar(30000);
  await ciclo();
  await a.sincronizar();
  assert.equal(a.state.players.length, 2, 'antes de 45 s continua no lobby');

  await srv.adiantar(16000);
  await a.ate((s) => s.players.length === 1, 'remoção do lobby');
  await jogo[0].sincronizar();
  assert.equal(jogo[0].state.players.length, 2, 'na partida a vaga é mantida');

  await srv.adiantar(31 * 60 * 1000);
  await ciclo();
  const c = await h.conectar(srv);
  const [e] = await c.enviar({ type: 'rejoin', code: vazia[0].code, token: vazia[0].token });
  assert.equal(e.code, 'no_room', 'sala sem ninguém há 30 min é apagada');
  await a.sincronizar();
  const [e2] = await c.enviar({ type: 'join', code: a.code, name: 'Gil' });
  assert.ok(!e2 || e2.type !== 'error', 'sala com alguém conectado permanece');
});
