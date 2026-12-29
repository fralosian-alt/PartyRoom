'use strict';
// D4: duas abas na mesma sala não podem se derrubar em ciclo.
// Executa o public/js/core/net.js real, uma instância por "aba", contra o servidor real.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const WebSocket = require('ws');
const h = require('./support/harness');

const FONTE = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'core', 'net.js'), 'utf8')
  .replace(/^import .*$/gm, '').replace(/^export /gm, '');
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

let srv;
const abas = [];
before(async () => (srv = await h.iniciarServidor()));
after(async () => {
  for (const a of abas) a.encerrar();
  await srv.parar();
});

function abrirAba(app) {
  const aba = { app, conexoes: 0, indicador: '', msgs: [], timers: new Set(), fim: false };
  const documento = { visibilityState: 'visible', addEventListener: (_, f) => (aba.aoExibir = f) };
  class WS extends WebSocket {
    constructor(url) { super(url); aba.conexoes++; }
  }
  const agendar = (f, ms) => { const t = setTimeout(() => !aba.fim && f(), ms); aba.timers.add(t); return t; };
  const rede = new Function('app', 'toast', 'setConn', 'WebSocket', 'location', 'document', 'setTimeout', 'setInterval',
    `${FONTE}\nreturn { connect, onMessage, send, socket: () => ws };`)(
    app, () => {}, (ok, texto) => (aba.indicador = ok ? 'Conectado' : texto || 'Reconectando…'),
    WS, { protocol: 'http:', host: `127.0.0.1:${srv.port}` }, documento, agendar, () => 0);
  rede.onMessage((m) => {
    aba.msgs.push(m);
    if (m.type === 'joined') { app.me = { id: m.playerId, token: m.token, code: m.code }; app.pending = null; }
    if (m.type === 'state') aba.estado = m.state;
  });
  Object.assign(aba, {
    rede,
    exibir: () => aba.aoExibir(),
    encerrar() { aba.fim = true; aba.timers.forEach(clearTimeout); rede.socket()?.terminate(); },
  });
  abas.push(aba);
  rede.connect();
  return aba;
}

async function duasAbas() {
  const a = abrirAba({ me: {}, pending: { type: 'create', name: 'Ana' } });
  await pausa(300);
  const b = abrirAba({ me: { ...a.app.me }, pending: null }); // mesma sessão guardada no navegador
  return [a, b];
}

test('a aba substituída para de reconectar', async () => {
  const [a, b] = await duasAbas();
  await pausa(3000);
  assert.deepEqual([a.conexoes, b.conexoes], [1, 1]);
  assert.equal(a.indicador, 'Aberto em outra aba');
  assert.equal(b.indicador, 'Conectado');
  assert.equal(b.estado.players.length, 1);
});

test('voltar à aba antiga retoma a sessão uma vez, sem ciclo', async () => {
  const [a, b] = await duasAbas();
  await pausa(800);
  a.exibir();
  await pausa(2500);
  assert.deepEqual([a.conexoes, b.conexoes], [2, 1]);
  assert.equal(a.indicador, 'Conectado');
  assert.equal(b.indicador, 'Aberto em outra aba');
});

test('uma queda comum continua reconectando sozinha', async () => {
  const a = abrirAba({ me: {}, pending: { type: 'create', name: 'Ana' } });
  await pausa(300);
  const id = a.app.me.id;
  a.rede.socket().terminate();
  await pausa(1500);
  assert.equal(a.conexoes, 2);
  assert.equal(a.indicador, 'Conectado');
  assert.equal(a.app.me.id, id);
});
