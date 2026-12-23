'use strict';
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./support/harness');

let srv;
before(async () => (srv = await h.iniciarServidor()));
after(async () => srv.parar());

async function retomar(antigo) {
  const c = await h.conectar(srv);
  c.send({ type: 'rejoin', code: antigo.code, token: antigo.token });
  await c.ate((s) => s.players.some((p) => p.id === c.id && p.connected), 'retomada');
  return c;
}
const caiu = (obs, quem) => obs.ate((s) => h.jogador(s, quem) && !h.jogador(s, quem).connected, 'queda');

describe('desconexão e reconexão', { concurrency: true }, () => {
  test('queda no meio do turno e retorno com o mesmo estado', async () => {
    const [a, b] = await h.sala(srv, 'Ana', 'Bia');
    await h.iniciar(a);
    a.send({ type: 'pick', letter: 'A' });
    await b.ate((s) => s.turnPlayerId === b.id, 'vez da Bia');
    const fimDoTurno = b.state.turnEndsAt;
    await b.fechar();
    await caiu(a, b);
    assert.equal(a.state.turnPlayerId, b.id, 'o turno continua correndo');
    const b2 = await retomar(b);
    assert.equal(b2.id, b.id);
    assert.equal(b2.state.turnEndsAt, fimDoTurno, 'cronômetro não reinicia');
    assert.deepEqual(b2.state.usedLetters, [{ l: 'A', by: a.id }]);
    b2.send({ type: 'pick', letter: 'B' });
    await a.ate((s) => s.usedLetters.length === 2, 'jogada após retorno');
  });

  test('anfitrião cai: o papel passa e não volta automaticamente', async () => {
    const [a, b] = await h.sala(srv, 'Ana', 'Bia');
    await a.fechar();
    await b.ate((s) => s.hostId === b.id, 'novo anfitrião');
    const a2 = await retomar(a);
    assert.equal(a2.state.hostId, b.id);
    await h.configurar(b, { turnTime: 20 });
  });

  test('desconectado na sua vez perde a rodada quando o tempo acaba', async () => {
    const [a, b] = await h.sala(srv, 'Ana', 'Bia');
    await h.configurar(a, { turnTime: 5 });
    await h.iniciar(a);
    await a.fechar();
    const s = await b.ate((x) => x.phase === 'roundResult', 'fim da rodada');
    assert.equal(s.result.loserId, a.id);
  });

  test('sair durante a partida mantém a vaga e permite voltar pelo nome', async () => {
    const [a, b] = await h.sala(srv, 'Ana', 'Bia');
    await h.iniciar(a);
    b.send({ type: 'leave' });
    await caiu(a, b);
    assert.equal(a.state.players.length, 2);
    const c = await h.conectar(srv);
    c.send({ type: 'join', code: a.code, name: 'bia' });
    await c.ate((s) => s.players.every((p) => p.connected), 'retomada pelo nome');
    assert.equal(c.id, b.id);
    assert.equal(c.token, b.token);
  });

  test('nova aba com o mesmo token substitui a antiga (código 4000)', async () => {
    const [a] = await h.sala(srv, 'Ana', 'Bia');
    const a2 = await retomar(a);
    assert.equal(await a.fechado, 4000);
    assert.equal(a2.state.players.length, 2);
    assert.equal(a2.state.hostId, a2.id);
  });

  test('token errado e sala inexistente', async () => {
    const [a] = await h.sala(srv, 'Ana');
    const c = await h.conectar(srv);
    const [e1] = await c.enviar({ type: 'rejoin', code: a.code, token: 'x' });
    assert.equal(e1.code, 'bad_token');
    const [e2] = await c.enviar({ type: 'rejoin', code: 'IIIII', token: a.token });
    assert.equal(e2.code, 'no_room');
  });

  test('iniciar remove quem está desconectado', async () => {
    const [a, , c] = await h.sala(srv, 'Ana', 'Bia', 'Caio');
    await c.fechar();
    await caiu(a, c);
    const s = await h.iniciar(a);
    assert.equal(s.players.length, 2);
  });
});
