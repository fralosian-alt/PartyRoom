'use strict';
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./support/harness');

let srv;
before(async () => (srv = await h.iniciarServidor()));
after(async () => srv.parar());

const resultado = (c, rodada) => c.ate((s) => s.phase === 'roundResult' && s.round === rodada, `resultado ${rodada}`);
const jogando = (c, rodada) => c.ate((s) => s.phase === 'playing' && s.round === rodada, `rodada ${rodada}`);

/** Passa a vez até chegar ao alvo e deixa o tempo dele acabar. */
async function fazerPerder(clientes, alvo) {
  while (clientes[0].state.turnPlayerId !== alvo.id) await h.passarVez(clientes);
  return clientes[0].ate((s) => s.phase !== 'playing', 'estouro do tempo');
}

describe('turnos e letras', { concurrency: true }, () => {
  test('revelação de 3 s, depois o primeiro da lista joga com 10 s', async () => {
    const [a, b] = await h.sala(srv, 'Ana', 'Bia');
    a.send({ type: 'start' });
    const r = await a.ate((s) => s.phase === 'reveal', 'revelação');
    assert.ok(Math.abs(r.revealEndsAt - r.now - 3000) < 100);
    assert.ok(r.theme.t && r.theme.e);
    assert.equal(r.turnPlayerId, a.id);
    assert.deepEqual(await a.enviar({ type: 'pick', letter: 'A' }), [], 'não joga durante a revelação');
    const s = await jogando(b, 1);
    assert.ok(Math.abs(s.turnEndsAt - s.now - 10000) < 100);
    assert.equal(s.deck.used.length, 1);
  });

  test('só o jogador da vez escolhe; letra usada ou inválida é ignorada', async () => {
    const [a, b] = await h.sala(srv, 'Ana', 'Bia');
    await h.iniciar(a);
    assert.deepEqual(await b.enviar({ type: 'pick', letter: 'A' }), []);
    a.send({ type: 'pick', letter: 'a' });
    const s = await b.ate((x) => x.usedLetters.length === 1, 'letra');
    assert.deepEqual(s.usedLetters, [{ l: 'A', by: a.id }]);
    assert.equal(s.turnPlayerId, b.id);
    for (const letter of ['A', 'K', '1', 'AB', '']) {
      assert.deepEqual(await b.enviar({ type: 'pick', letter }), [], `letra "${letter}"`);
    }
  });

  for (const [letterSet, total] of [['easy', 21], ['full', 26]]) {
    test(`usar as ${total} letras encerra sem perdedor e o início gira`, async () => {
      const cs = await h.sala(srv, 'Ana', 'Bia');
      const [a, b] = cs;
      await h.configurar(a, { letterSet });
      await h.iniciar(a);
      const tema1 = a.state.theme.t;
      for (let i = 0; i < total; i++) await h.passarVez(cs);
      const r = await resultado(a, 1);
      assert.deepEqual(r.result, { loserId: null, reason: 'allLetters', eliminated: false, lettersUsed: total, final: false });
      assert.ok(r.players.every((p) => p.penalties === 0));
      a.send({ type: 'next' });
      const s = await jogando(a, 2);
      assert.equal(s.turnPlayerId, b.id);
      assert.deepEqual(s.usedLetters, []);
      assert.notEqual(s.theme.t, tema1);
    });
  }

  test('tempo esgotado: perde vida, avança sozinho em 8 s', async () => {
    const [a] = await h.sala(srv, 'Ana', 'Bia');
    await h.configurar(a, { turnTime: 5 });
    await h.iniciar(a);
    const ini = Date.now();
    const r = await resultado(a, 1);
    assert.ok(Date.now() - ini >= 5000);
    assert.equal(r.result.loserId, a.id);
    assert.equal(r.result.reason, 'timeout');
    assert.equal(h.jogador(r, a).penalties, 1);
    assert.equal(h.jogador(r, a).lives, 2);
    assert.deepEqual(await a.enviar({ type: 'pick', letter: 'A' }), [], 'jogada atrasada é ignorada');
    const fim = Date.now();
    await jogando(a, 2);
    assert.ok(Date.now() - fim >= 10000, '8 s de resultado + 3 s de revelação');
  });

  test('baralho esgotado é reembaralhado com aviso', async () => {
    const cs = await h.sala(srv, 'Ana', 'Bia');
    const [a] = cs;
    await h.configurar(a, { categories: [] });
    await a.enviar({ type: 'addTheme', text: 'Frutas' });
    await h.iniciar(a);
    assert.equal(a.state.notice, null);
    for (let i = 0; i < 21; i++) await h.passarVez(cs);
    await resultado(a, 1);
    a.send({ type: 'next' });
    const s = await jogando(a, 2);
    assert.match(s.notice, /Todos os temas foram usados/);
    assert.equal(s.theme.t, 'Frutas');
  });

  test('entre rodadas o anfitrião adiciona tema e reembaralha', async () => {
    const cs = await h.sala(srv, 'Ana', 'Bia');
    const [a] = cs;
    await h.iniciar(a);
    for (let i = 0; i < 21; i++) await h.passarVez(cs);
    await resultado(a, 1);
    const total = a.state.deck.total;
    await a.enviar({ type: 'addTheme', text: 'Flores' });
    assert.equal(a.state.deck.total, total + 1);
    await a.enviar({ type: 'reshuffle' });
    assert.equal(a.state.notice, 'Baralho embaralhado!');
    assert.equal(a.state.deck.used.length, 1, 'só a carta atual continua marcada');
  });
});

describe('partidas completas', { concurrency: true }, () => {
  test('eliminatória com 3 jogadores até o vencedor e revanche', async () => {
    const cs = await h.sala(srv, 'Ana', 'Bia', 'Caio');
    const [a, b, c] = cs;
    await h.configurar(a, { turnTime: 5, lives: 2 });
    await h.iniciar(a);
    let rodada = 1;
    for (const alvo of [c, c, b, b]) {
      await jogando(a, rodada);
      await Promise.all(cs.map((x) => jogando(x, rodada)));
      if (h.jogador(a.state, c).eliminated) assert.notEqual(a.state.turnPlayerId, c.id);
      await fazerPerder(cs, alvo);
      const r = await resultado(a, rodada);
      assert.equal(r.result.loserId, alvo.id);
      if (rodada < 4) {
        assert.equal(r.result.final, false);
        assert.equal(r.result.eliminated, rodada === 2);
        a.send({ type: 'next' });
        rodada++;
      }
    }
    assert.equal(a.state.result.final, true);
    const t = Date.now();
    const f = await a.ate((s) => s.phase === 'final', 'tela final');
    assert.ok(Date.now() - t >= 5500, 'avança sozinho após 6 s');
    assert.deepEqual(f.ranking.map((x) => [x.id, x.place]), [[a.id, 1], [b.id, 2], [c.id, 3]]);
    assert.deepEqual(f.winnerIds, [a.id]);
    a.send({ type: 'rematch' });
    const l = await b.ate((s) => s.phase === 'lobby', 'lobby');
    assert.equal(l.round, 0);
    assert.equal(l.settings.lives, 2, 'configurações mantidas');
    assert.ok(l.players.every((p) => p.penalties === 0 && !p.eliminated));
    assert.deepEqual([l.usedLetters, l.ranking, l.winnerIds, l.deck.used], [[], [], [], []]);
    await h.iniciar(a);
  });

  test('modo por rodadas (3) com empate no primeiro lugar', async () => {
    const cs = await h.sala(srv, 'Ana', 'Bia', 'Caio');
    const [a, b, c] = cs;
    await h.configurar(a, { turnTime: 5, mode: 'rounds', rounds: 3 });
    await h.iniciar(a);
    assert.equal(a.state.totalRounds, 3);
    for (let rodada = 1; rodada <= 3; rodada++) {
      await Promise.all(cs.map((x) => jogando(x, rodada)));
      await fazerPerder(cs, c);
      const r = await resultado(a, rodada);
      assert.equal(r.result.eliminated, false);
      assert.equal(r.result.final, rodada === 3);
      a.send({ type: 'next' });
    }
    const f = await a.ate((s) => s.phase === 'final', 'final');
    assert.deepEqual(f.ranking.map((x) => [x.id, x.place, x.penalties]), [[a.id, 1, 0], [b.id, 1, 0], [c.id, 3, 3]]);
    assert.deepEqual(f.winnerIds, [a.id, b.id]);
  });
});
