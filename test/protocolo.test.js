'use strict';
// Compara, byte a byte, tudo o que o servidor envia num roteiro fixo com a gravação feita
// no código anterior à separação em módulos (commit cd43df0). Só os instantes são normalizados.
// Regravar (apenas se o protocolo mudar de propósito): GRAVAR_PROTOCOLO=1 npm test
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const h = require('./support/harness');

const GRAVACAO = path.join(__dirname, 'fixtures', 'protocolo.json');
const INSTANTES = new Set(['now', 't', 'turnEndsAt', 'revealEndsAt', 'nextAt']);
const normalizar = (m) => JSON.stringify(m, (k, v) => (INSTANTES.has(k) && v > 0 ? 1 : v));
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

test('o protocolo WebSocket é idêntico ao gravado antes da refatoração', async (t) => {
  process.env.NODE_OPTIONS = `--require ${JSON.stringify(path.join(__dirname, 'support', 'deterministico.js'))}`;
  const srv = await h.iniciarServidor();
  delete process.env.NODE_OPTIONS;
  t.after(() => srv.parar());

  const todos = {};
  const vivos = () => Object.values(todos).filter((c) => c.ws.readyState === 1);
  const assentar = async () => {
    for (const c of vivos()) await c.sincronizar();
    await pausa(90); // respeita o limite de 30 mensagens/s
  };
  const novo = async (nome) => (todos[nome] = await h.conectar(srv));
  const enviar = async (c, msg) => {
    c.send(msg);
    await assentar();
  };
  const fase = async (phase, round) => {
    for (const c of vivos().filter((x) => x.state && x !== todos.c)) { // c foi removido da sala
      await c.ate((s) => s.phase === phase && (round === undefined || s.round === round), phase, 30000); // inclui o avanço automático
    }
    await assentar();
  };

  const a = await novo('a');
  await enviar(a, { type: 'pick', letter: 'A' }); // sem sessão
  await enviar(a, { type: 'constructor' });
  await enviar(a, { type: 'create', name: '' });
  await enviar(a, { type: 'create', name: 'Ana' });
  const b = await novo('b');
  await enviar(b, { type: 'join', code: 'IIIII', name: 'Bia' });
  await enviar(b, { type: 'join', code: a.code, name: 'Ana' });
  await enviar(b, { type: 'join', code: a.code, name: '' });
  await enviar(b, { type: 'join', code: a.code, name: 'Bia' });
  const c = await novo('c');
  await enviar(c, { type: 'join', code: a.code, name: 'Caio' });
  for (const type of ['constructor', '__proto__', 'toString', 'hasOwnProperty', 'desconhecido']) {
    await enviar(a, { type });
  }
  await enviar(b, { type: 'start' });
  await enviar(a, { type: 'settings' });
  await enviar(a, { type: 'settings', settings: { maxPlayers: 3, turnTime: 5, mode: 'rounds', rounds: 3, lives: 2, letterSet: 'full' } });
  const d = await novo('d');
  await enviar(d, { type: 'join', code: a.code, name: 'Duda' }); // sala cheia
  await enviar(a, { type: 'settings', settings: { letterSet: 'easy', categories: [] } });
  await enviar(a, { type: 'start' }); // sem cartas
  await enviar(a, { type: 'settings', settings: { categories: ['animais', 'comida'] } });
  await enviar(a, { type: 'addTheme', text: 'Coisas que se leva para a praia' });
  await enviar(a, { type: 'addTheme', text: 'Flores' });
  await enviar(a, { type: 'removeTheme', id: 'c1' });
  await enviar(a, { type: 'move', id: c.id, dir: -1 });
  await enviar(a, { type: 'shuffleOrder' });
  await enviar(a, { type: 'reshuffle' });
  await enviar(a, { type: 'kick', id: c.id });

  // partida por rodadas: todas as letras, depois dois estouros de tempo
  await enviar(a, { type: 'start' });
  await enviar(d, { type: 'join', code: a.code, name: 'Duda' }); // já começou
  await fase('playing', 1);
  const letras = a.state.letters;
  const da = () => [a, b].find((x) => x.id === a.state.turnPlayerId);
  await enviar([a, b].find((x) => x !== da()), { type: 'pick', letter: 'A' });
  await enviar(da(), { type: 'pick', letter: 'K' });
  for (const [i, letter] of letras.entries()) {
    if (i === 3) {
      await b.fechar();
      await assentar();
      const b2 = await novo('b2');
      await enviar(b2, { type: 'rejoin', code: a.code, token: 'errado' });
      await enviar(b2, { type: 'rejoin', code: a.code, token: b.token });
    }
    const quem = [a, todos.b2 || b].find((x) => x.id === a.state.turnPlayerId);
    await enviar(quem, { type: 'pick', letter });
  }
  await fase('roundResult', 1);
  await enviar(a, { type: 'addTheme', text: 'Cores' });
  await enviar(a, { type: 'reshuffle' });
  await enviar(a, { type: 'next' });
  await fase('roundResult', 2);
  await enviar(a, { type: 'next' });
  await fase('roundResult', 3);
  await enviar(a, { type: 'next' });
  await fase('final');
  await enviar(a, { type: 'rematch' });

  // partida eliminatória até o fim, com avanço automático
  await enviar(a, { type: 'settings', settings: { mode: 'elimination' } });
  await enviar(a, { type: 'start' });
  for (let r = 1; r <= 3; r++) await fase('roundResult', r);
  await fase('final');
  await enviar(a, { type: 'rematch' });
  await enviar(todos.b2, { type: 'leave' });
  const a2 = await novo('a2');
  a2.send({ type: 'rejoin', code: a.code, token: a.token }); // substitui a aba antiga
  const codigo = await a.fechado; // só então dá para sincronizar os demais
  await assentar();
  todos.fechamentoAntigo = { msgs: [{ codigo }], ws: { readyState: 3 } };
  await enviar(a2, { type: 'leave' });
  await enviar(a2, { type: 'ping', t: 5 });

  const recebido = {};
  for (const [nome, cli] of Object.entries(todos)) {
    recebido[nome] = cli.msgs.filter((m) => m.type !== 'pong').map(normalizar);
  }
  if (process.env.GRAVAR_PROTOCOLO) fs.writeFileSync(GRAVACAO, JSON.stringify(recebido, null, 0) + '\n');
  const gravado = JSON.parse(fs.readFileSync(GRAVACAO, 'utf8'));
  assert.deepEqual(Object.keys(recebido), Object.keys(gravado));
  for (const nome of Object.keys(gravado)) {
    assert.equal(recebido[nome].length, gravado[nome].length, `quantidade de mensagens de ${nome}`);
    gravado[nome].forEach((m, i) => assert.equal(recebido[nome][i], m, `mensagem ${i} de ${nome}`));
  }
});
