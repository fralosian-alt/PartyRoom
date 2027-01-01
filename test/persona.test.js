'use strict';
// Regras do Persona no próprio processo, com relógio simulado, e um teste por WebSocket real.
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const rooms = require('../server/core/rooms');
const { addPlayer, attach } = require('../server/core/players');
const { handle, disconnect } = require('../server/core/router');
const persona = require('../server/games/persona');
const { IDENTITIES, validateIdentities } = require('../server/games/persona/identities');
const h = require('./support/harness');

const NOMES = ['Ana', 'Bia', 'Caio', 'Duda', 'Eva', 'Fabio', 'Gil', 'Hugo', 'Ivo'];
const fakeWs = () => ({
  readyState: 1, ctx: null, msgs: [],
  send(x) { this.msgs.push(JSON.parse(x)); }, close() {},
  get s() { return this.msgs.findLast((m) => m.type === 'state').state; },
  get erro() { return this.msgs.findLast((m) => m.type === 'error')?.msg; },
});

function sala(t, n, rounds = 1) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1000 });
  const room = rooms.newRoom(persona);
  rooms.rooms.set(room.code, room);
  const ws = NOMES.slice(0, n).map((nome) => {
    const w = fakeWs();
    const p = addPlayer(room, nome);
    room.hostId ??= p.id;
    w.id = p.id;
    attach(w, room, p);
    return w;
  });
  handle(ws[0], { type: 'settings', settings: { rounds } });
  t.after(() => rooms.deleteRoom(room));
  const x = {
    room, ws,
    tick: (ms) => t.mock.timers.tick(ms),
    de: (id) => ws.find((w) => w.id === id),
    ativo: () => x.de(room.game.turnId),
    outros: () => ws.filter((w) => w.id !== room.game.turnId),
    iniciar() { handle(ws[0], { type: 'start' }); },
    prontos() { ws.forEach((w) => w.ctx && handle(w, { type: 'ready' })); },
    jogar() { x.iniciar(); x.prontos(); },
    palpite(votos) { // votos: um booleano (ou null) por votante
      const a = x.ativo();
      const quem = x.outros();
      handle(a, { type: 'guess' });
      x.tick(10000);
      quem.forEach((w, i) => votos[i] != null && handle(w, { type: 'vote', approve: votos[i] }));
      if (room.game.step === 'vote') x.tick(10000);
      return a;
    },
    j: (w) => room.players.find((p) => p.id === w.id),
  };
  return x;
}

describe('banco de identidades', () => {
  test('140 nomes únicos, sete categorias equilibradas, dicas preenchidas e estrutura válida', () => {
    assert.deepEqual(validateIdentities(), []);
    assert.equal(IDENTITIES.length, 140);
    assert.equal(new Set(IDENTITIES.map((i) => i.name)).size, IDENTITIES.length);
    assert.equal(new Set(IDENTITIES.map((i) => i.category)).size, 7);
    for (const category of new Set(IDENTITIES.map((i) => i.category))) {
      assert.equal(IDENTITIES.filter((i) => i.category === category).length, 20, category);
    }
    const limpa = (s) => s.toLowerCase().split(/[^a-zà-ú]+/).filter((p) => p.length > 3);
    for (const i of IDENTITIES) {
      assert.ok(i.hint.trim().length > 20, `${i.name}: dica muito curta`);
      const palavras = limpa(i.hint.replace(/^Categoria: [^.]+\./, ''));
      for (const p of limpa(i.name)) assert.ok(!palavras.includes(p), `${i.name}: a dica contém "${p}"`);
    }
  });

  test('validador sinaliza dados vazios, nomes duplicados e categorias/quantidade incorretas', () => {
    const problems = validateIdentities([
      { name: 'Pessoa', category: 'A', hint: 'Uma pista útil.' },
      { name: 'pessoa', category: 'A', hint: '' },
      { name: '', category: '', hint: '' },
    ]);
    assert.ok(problems.some((p) => p.includes('duplicate name')));
    assert.ok(problems.some((p) => p.includes('empty name')));
    assert.ok(problems.some((p) => p.includes('empty category')));
    assert.ok(problems.some((p) => p.includes('empty hint')));
    assert.ok(problems.some((p) => p.includes('expected 140 identities')));
    assert.ok(problems.some((p) => p.includes('expected 7 categories')));
  });
});

describe('Persona', () => {
  test('distribui identidades diferentes e nunca envia a própria', (t) => {
    const x = sala(t, 8);
    x.iniciar();
    const nomes = [...x.room.game.identities.values()].map((i) => i.name);
    assert.equal(new Set(nomes).size, 8);
    for (const w of x.ws) {
      const minha = x.room.game.identities.get(w.id);
      assert.equal(w.s.players.find((p) => p.id === w.id).identity, null);
      assert.equal(w.s.players.filter((p) => p.identity).length, 7);
      assert.ok(!JSON.stringify(w.msgs).includes(JSON.stringify(minha.name)), 'nome próprio em alguma mensagem');
      assert.ok(!JSON.stringify(w.msgs).includes(minha.hint));
    }
  });

  test('de 2 a 8 jogadores', (t) => {
    const x = sala(t, 9);
    x.iniciar();
    assert.match(x.ws[0].erro, /no máximo 8/);
    assert.equal(x.room.phase, 'lobby');
  });

  test('começa só quando os conectados estão prontos; todos veem o mesmo turno', (t) => {
    const x = sala(t, 3);
    x.iniciar();
    handle(x.ws[0], { type: 'ready' });
    handle(x.ws[1], { type: 'ready' });
    handle(x.ws[1], { type: 'ready', value: false });
    handle(x.ws[2], { type: 'ready' });
    assert.equal(x.room.phase, 'check');
    handle(x.ws[1], { type: 'ready' });
    assert.equal(x.room.phase, 'turn');
    assert.deepEqual(x.ws.map((w) => [w.s.turnPlayerId, w.s.roundEndsAt]), Array(3).fill([x.ws[0].id, 1000 + 10 * 60000]));
  });

  for (const value of ['sim', 'nao', 'talvez']) {
    test(`resposta ${value} encerra a vez e não aceita repetição ou resposta fora da vez`, (t) => {
      const x = sala(t, 3);
      x.jogar();
      const [a, b] = x.ws;
      handle(b, { type: 'answer', value }); // fora da vez
      handle(a, { type: 'answer', value });
      assert.equal(x.room.game.turnId, b.id);
      assert.equal(x.room.game.lastAnswer.by, a.id);
      assert.equal(x.room.game.lastAnswer.value, value);
      handle(a, { type: 'answer', value }); // duplicada
      assert.equal(x.room.game.turnId, b.id);
      assert.equal(x.room.game.lastAnswer.by, a.id);
      assert.ok(x.room.players.every((p) => p.game.score === 0 && p.game.roundScore === 0));
    });
  }

  for (const n of [2, 3, 4, 8]) {
    test(`a ordem estabelecida alterna entre todos os elegíveis (${n} jogadores)`, (t) => {
      const x = sala(t, n);
      x.jogar();
      const ordem = x.room.players.map((p) => p.id);
      for (let i = 0; i < ordem.length * 2; i++) {
        const atual = x.ativo();
        assert.equal(atual.id, ordem[i % ordem.length]);
        handle(atual, { type: 'answer', value: 'sim' });
      }
      assert.equal(x.room.game.turnId, ordem[0]);
    });
  }

  test('responde direto, sem etapa de pergunta e sem limite por pergunta', (t) => {
    const x = sala(t, 2);
    x.jogar();
    handle(x.ws[0], { type: 'ask' }); // mensagem que não existe mais
    x.tick(60000);
    assert.deepEqual([x.room.game.step, x.room.game.turnId], ['idle', x.ws[0].id]);
    handle(x.ws[0], { type: 'answer', value: 'talvez' });
    assert.equal(x.room.game.turnId, x.ws[1].id);
  });

  test('palpite: 10 s para falar, 10 s para votar, sem voto próprio', (t) => {
    const x = sala(t, 3);
    x.jogar();
    const a = x.ativo();
    handle(a, { type: 'guess' });
    handle(x.ws[1], { type: 'vote', approve: true }); // antes da votação
    x.tick(10000);
    assert.equal(x.room.game.step, 'vote');
    handle(a, { type: 'vote', approve: true });
    assert.equal(x.room.game.votes.size, 0);
    handle(x.ws[1], { type: 'vote', approve: true });
    handle(x.ws[1], { type: 'vote', approve: false }); // repetido
    assert.equal(x.room.game.votes.get(x.ws[1].id), true);
    handle(x.ws[2], { type: 'vote', approve: true });
    assert.equal(x.room.game.lastGuess.ok, true);
    assert.equal(x.j(a).game.status, 'solved');
    assert.equal(x.room.game.turnId, x.ws[1].id);
  });

  for (const [n, votos, ok] of [[2, [true], true], [2, [null], false], [3, [true, false], false], [3, [true, true], true],
    [4, [true, true, false], true], [5, [true, true, false, false], false], [5, [true, true, true, null], true]]) {
    test(`maioria estrita: ${n} jogadores, votos ${votos} → ${ok}`, (t) => {
      const x = sala(t, n);
      x.jogar();
      const a = x.palpite(votos);
      assert.equal(x.room.game.lastGuess.ok, ok);
      assert.equal(x.j(a).game.errors, ok ? 0 : 1);
    });
  }

  test('desconectados ficam fora do quórum; sem votantes, o palpite é cancelado', (t) => {
    const x = sala(t, 4);
    x.jogar();
    const [a, b, c, d] = x.ws;
    handle(a, { type: 'guess' });
    x.tick(10000);
    handle(b, { type: 'vote', approve: true });
    disconnect(c);
    disconnect(d);
    assert.equal(x.room.game.lastGuess.ok, true);
    handle(b, { type: 'guess' });
    x.tick(10000);
    disconnect(a);
    x.tick(10000);
    assert.equal(x.room.game.lastGuess.ok, null);
    assert.equal(x.j(b).game.errors, 0);
    assert.equal(x.room.game.turnId, b.id);
  });

  test('queda do jogador da vez passa o turno; ao voltar, segue no jogo com o mesmo estado', (t) => {
    const x = sala(t, 3);
    x.jogar();
    const a = x.ativo();
    handle(a, { type: 'hint', target: x.ws[2].id });
    handle(a, { type: 'guess' });
    disconnect(a);
    assert.equal(x.room.game.turnId, x.ws[1].id);
    assert.equal(x.j(a).game.errors, 0);
    const novo = fakeWs();
    const outro = fakeWs();
    handle(outro, { type: 'join', code: x.room.code, name: 'Ana' });
    assert.match(outro.erro, /mesmo navegador/, 'não se assume a vaga pelo nome');
    handle(novo, { type: 'rejoin', code: x.room.code, token: x.j(a).token });
    assert.equal(novo.s.you.helper, x.ws[2].id);
    assert.equal(novo.s.players.find((p) => p.id === a.id).identity, null);
  });

  test('dica é um pedido a outro participante: um por rodada, sem texto automático, desconta 25', (t) => {
    const x = sala(t, 3);
    x.jogar();
    const [a, b, c] = x.ws;
    handle(b, { type: 'hint', target: c.id }); // fora do turno
    handle(a, { type: 'hint' }); // sem escolher ninguém
    handle(a, { type: 'hint', target: a.id });
    assert.equal(x.j(a).game.helper, null);
    handle(a, { type: 'hint', target: b.id });
    handle(a, { type: 'hint', target: c.id }); // segunda na mesma rodada
    assert.deepEqual([b.s.you.helpFrom, c.s.you.helpFrom], [[a.id], []]);
    assert.ok(!JSON.stringify(x.ws.map((w) => w.msgs)).includes('Categoria: '), 'nenhuma dica do banco é enviada');
    handle(c, { type: 'helpDone', from: a.id }); // não foi chamado
    assert.equal(a.s.you.helpDone, false);
    handle(b, { type: 'helpDone', from: a.id });
    assert.deepEqual([a.s.you.helpDone, b.s.you.helpFrom], [true, []]);
    x.palpite([true, true]);
    assert.equal(x.j(a).game.roundScore, 100 + x.room.game.bonus - 25);
  });

  test('se quem ia ajudar cair antes, dá para pedir a outra pessoa', (t) => {
    const x = sala(t, 3);
    x.jogar();
    const [a, b, c] = x.ws;
    handle(a, { type: 'hint', target: b.id });
    disconnect(b);
    handle(a, { type: 'hint', target: c.id });
    assert.equal(x.j(a).game.helper, c.id);
  });

  test('bônus proporcional ao tempo, erros descontam 10, desistência vale 0', (t) => {
    const x = sala(t, 3);
    x.jogar(); // rodada de 10 min
    const [a, b, c] = x.ws;
    x.tick(5 * 60000);
    x.palpite([false, false]);
    handle(b, { type: 'giveUp' });
    x.palpite([true, true]); // vez do c
    assert.equal(x.j(c).game.roundScore, 100 + x.room.game.bonus);
    assert.ok(x.room.game.bonus >= 23 && x.room.game.bonus <= 25);
    assert.equal(x.room.game.turnId, a.id);
    x.palpite([true, true]);
    assert.equal(x.room.phase, 'roundResult');
    assert.equal(x.j(a).game.score, 100 + x.room.game.bonus - 10);
    assert.equal(x.j(b).game.score, 0);
    const soma = x.room.players.map((p) => p.game.score);
    handle(a, { type: 'vote', approve: true });
    handle(a, { type: 'guess' });
    assert.deepEqual(x.room.players.map((p) => p.game.score), soma, 'eventos repetidos não pontuam');
  });

  test('pedido de troca: só o alvo é avisado; recusa bloqueia apenas aquele par', (t) => {
    const x = sala(t, 4);
    x.iniciar();
    const [a, b, c, d] = x.ws;
    const de = (w) => x.room.game.identities.get(w.id);
    const antes = de(b).name;
    handle(a, { type: 'swapRequest', target: b.id });
    handle(a, { type: 'swapRequest', target: a.id });
    assert.deepEqual(b.s.you.incoming, [{ from: a.id, kind: 'identity' }]);
    assert.deepEqual([c.s.you.incoming, d.s.you.incoming], [[], []]);
    handle(b, { type: 'swapAnswer', from: a.id, change: false });
    assert.equal(de(b).name, antes);
    handle(a, { type: 'swapRequest', target: b.id });
    handle(a, { type: 'swapRequest', target: b.id, kind: 'category' }); // recusa vale para os dois tipos
    assert.deepEqual(b.s.you.incoming, []);
    assert.deepEqual(a.s.you.refused, [b.id]);
    handle(c, { type: 'swapRequest', target: b.id });
    handle(b, { type: 'swapAnswer', from: c.id, change: true });
    assert.notEqual(de(b).name, antes);
    assert.ok(!JSON.stringify(b.msgs).includes(JSON.stringify(de(b).name)));
    x.prontos();
    handle(d, { type: 'swapRequest', target: a.id }); // depois do início não há troca
    assert.deepEqual(a.s.you.incoming, []);
  });

  test('não há limite de pedidos, mesmo esgotando as identidades da categoria', (t) => {
    const x = sala(t, 8);
    handle(x.ws[0], { type: 'settings', settings: { categories: ['Animal'] } });
    x.iniciar();
    const [a, b] = x.ws;
    for (let i = 0; i < 40; i++) {
      const antes = x.room.game.identities.get(b.id).name;
      handle(a, { type: 'swapRequest', target: b.id });
      handle(b, { type: 'swapAnswer', from: a.id, change: true });
      const nomes = [...x.room.game.identities.values()].map((v) => v.name);
      assert.notEqual(x.room.game.identities.get(b.id).name, antes);
      assert.equal(new Set(nomes).size, 8);
    }
    for (const w of x.ws.slice(1)) handle(a, { type: 'swapRequest', target: w.id });
    assert.ok(x.ws.slice(1).every((w) => w.s.you.incoming.length === 1));
  });

  test('troca de categoria muda a categoria sem revelar a identidade ao dono', (t) => {
    const x = sala(t, 3);
    handle(x.ws[0], { type: 'settings', settings: { categories: ['Animal', 'Objeto'] } });
    x.iniciar();
    const [a, b] = x.ws;
    for (let i = 0; i < 6; i++) {
      const antes = x.room.game.identities.get(b.id);
      handle(a, { type: 'swapRequest', target: b.id, kind: 'category' });
      assert.deepEqual(b.s.you.incoming, [{ from: a.id, kind: 'category' }]);
      handle(b, { type: 'swapAnswer', from: a.id, change: true });
      const depois = x.room.game.identities.get(b.id);
      assert.notEqual(depois.category, antes.category);
      assert.equal(b.s.players.find((p) => p.id === b.id).identity, null);
      assert.ok(!JSON.stringify(b.msgs).includes(JSON.stringify(depois.name)));
    }
    handle(a, { type: 'swapRequest', target: b.id, kind: 'qualquer' });
    assert.deepEqual(b.s.you.incoming, []);
  });

  test('com uma só categoria não existe troca de categoria', (t) => {
    const x = sala(t, 2);
    handle(x.ws[0], { type: 'settings', settings: { categories: ['Animal'] } });
    x.iniciar();
    handle(x.ws[0], { type: 'swapRequest', target: x.ws[1].id, kind: 'category' });
    assert.deepEqual(x.ws[1].s.you.incoming, []);
  });

  test('sorteio só nas categorias escolhidas, compartilhadas com todos; sem nenhuma não começa', (t) => {
    const x = sala(t, 8);
    const [host, b] = x.ws;
    handle(b, { type: 'settings', settings: { categories: [] } }); // convidado não altera
    assert.equal(x.room.settings.categories.length, 7);
    handle(host, { type: 'settings', settings: { categories: [] } });
    handle(host, { type: 'start' });
    assert.match(host.erro, /pelo menos uma categoria/);
    assert.equal(x.room.phase, 'lobby');
    handle(host, { type: 'settings', settings: { categories: ['Profissão', 'inexistente', 'Objeto'] } });
    assert.deepEqual(b.s.settings.categories, ['Objeto', 'Profissão']);
    x.iniciar();
    assert.ok([...x.room.game.identities.values()].every((i) => ['Objeto', 'Profissão'].includes(i.category)));
  });

  test('relógio zerado: a ação em curso termina e ninguém começa outra', (t) => {
    const x = sala(t, 2);
    x.jogar(); // 5 min
    const a = x.ativo();
    x.tick(5 * 60000 - 2000);
    handle(a, { type: 'guess' });
    x.tick(2000);
    assert.equal(x.room.phase, 'turn');
    assert.equal(x.room.game.timeUp, true);
    x.tick(8000);
    assert.equal(x.room.game.step, 'vote');
    x.tick(9999);
    assert.equal(x.room.phase, 'turn');
    handle(x.ws[1], { type: 'vote', approve: true });
    assert.equal(x.room.phase, 'roundResult');
    assert.ok(x.j(a).game.score >= 100);
  });

  test('relógio zerado sem ação em andamento encerra na hora', (t) => {
    const x = sala(t, 2);
    x.jogar();
    x.tick(5 * 60000);
    assert.equal(x.room.phase, 'roundResult');
  });

  for (const rounds of [1, 3, 5]) {
    test(`partida de ${rounds} rodada(s): novo sorteio, dicas renovadas e pontos acumulados`, (t) => {
      const x = sala(t, 2, rounds);
      x.iniciar();
      const vistas = new Set();
      for (let r = 1; r <= rounds; r++) {
        assert.equal(x.room.game.round, r);
        assert.ok(x.room.players.every((p) => !p.game.helper && p.game.status === 'playing' && !p.game.ready));
        vistas.add([...x.room.game.identities.values()].map((i) => i.name).join());
        x.prontos();
        assert.equal(x.room.game.roundEndsAt - Date.now(), 5 * 60000);
        handle(x.ativo(), { type: 'hint', target: x.outros()[0].id });
        x.palpite([true]);
        x.palpite([true]);
        assert.equal(x.room.phase, 'roundResult');
        assert.ok(x.ws.every((w) => w.s.players.every((p) => p.identity)), 'revela ao fim da rodada');
        handle(x.ws[1], { type: 'nextRound' }); // só o anfitrião
        handle(x.ws[0], { type: 'nextRound' });
      }
      assert.equal(vistas.size, rounds);
      assert.equal(x.room.phase, 'final');
      const { ranking } = x.ws[0].s;
      assert.equal(ranking.length, 2);
      assert.ok(ranking[0].score >= ranking[1].score && ranking[0].score > 100 * (rounds - 1));
      handle(x.ws[0], { type: 'rematch' });
      assert.equal(x.room.phase, 'lobby');
      assert.ok(x.room.players.every((p) => p.game.score === 0));
    });
  }
});

test('WebSocket real: cada participante recebe um estado sem a própria identidade', async (t) => {
  const srv = await h.iniciarServidor();
  t.after(() => srv.parar());
  const cs = await h.sala(srv, 'Ana', 'Bia', 'Caio');
  const [a] = cs;
  a.send({ type: 'selectGame', gameId: 'persona' });
  await a.ate((s) => s.gameId === 'persona', 'persona');
  a.send({ type: 'start' });
  for (const c of cs) await c.ate((s) => s.phase === 'check', 'conferência');
  for (const c of cs) c.send({ type: 'ready' });
  for (const c of cs) await c.ate((s) => s.phase === 'turn', 'turno');
  for (const c of cs) {
    const eu = c.state.players.find((p) => p.id === c.id);
    assert.equal(eu.identity, null);
    const meuNome = cs.find((o) => o !== c).state.players.find((p) => p.id === c.id).identity.name;
    assert.ok(!JSON.stringify(c.msgs).includes(JSON.stringify(meuNome)));
  }
  assert.equal(new Set(cs.map((c) => c.state.turnPlayerId)).size, 1);
});
