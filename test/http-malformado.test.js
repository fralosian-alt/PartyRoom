'use strict';
// Requisições malformadas não podem derrubar o processo nem afetar as salas (defeito D1).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const h = require('./support/harness');

/** Envia o caminho exatamente como escrito, sem normalização. */
const pedir = (srv, caminho, method = 'GET') =>
  new Promise((ok, erro) => {
    const req = http.request({ host: '127.0.0.1', port: srv.port, path: caminho, method, agent: false }, (res) => {
      res.resume();
      res.on('end', () => ok(res.statusCode));
    });
    req.setTimeout(3000, () => req.destroy(new Error('sem resposta: ' + caminho)));
    req.on('error', erro);
    req.end();
  });

const CASOS = [
  // byte nulo: derrubavam o servidor
  ['/%00', 400],
  ['/a%00b', 400],
  ['/index.html%00', 400],
  ['/index.html%00.png', 400],
  ['/%00?x=1', 400],
  ['/%00', 400, 'HEAD'],
  ['/%00', 400, 'POST'],
  // codificação inválida: já respondiam 400
  ['/%', 400],
  ['/%E0%A4%A', 400],
  ['/%C0%AF', 400],
  // outras entradas estranhas: o comportamento não muda
  ['/sala/%00', 200],
  ['/' + 'a'.repeat(5000), 404],
  ['/.', 404],
  ['/..%2F..%2Fetc%2Fpasswd', 403],
  ['/%0d%0a', 404],
];

test('requisições malformadas não derrubam o servidor nem afetam as salas', async (t) => {
  const srv = await h.iniciarServidor();
  t.after(() => srv.parar());

  const cs = await h.sala(srv, 'Ana', 'Bia');
  const [a, b] = cs;
  await h.iniciar(a);
  await h.passarVez(cs);
  await a.sincronizar();
  const foto = () => JSON.stringify([a.state.phase, a.state.players, a.state.usedLetters, a.state.turnPlayerId, a.state.turnEndsAt]);
  const antes = foto();

  for (const [caminho, status, metodo] of CASOS) {
    assert.equal(await pedir(srv, caminho, metodo), status, `${metodo || 'GET'} ${caminho.slice(0, 40)}`);
    assert.equal(srv.proc.exitCode, null, 'o processo continua vivo');
  }

  // a sala e as conexões continuam como antes, e a partida segue
  await a.sincronizar();
  await b.sincronizar();
  assert.equal(foto(), antes);
  assert.equal(a.ws.readyState, 1);
  assert.equal(b.ws.readyState, 1);
  await h.passarVez(cs);
  assert.equal(a.state.usedLetters.length, 2);

  // o servidor continua atendendo normalmente
  for (const u of ['/health', '/', '/sala/' + a.code]) assert.equal(await pedir(srv, u), 200, u);
  const [c] = await h.sala(srv, 'Caio');
  assert.equal(c.state.phase, 'lobby');
  assert.equal(srv.erros, '', 'nada escrito em stderr');
});
