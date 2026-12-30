'use strict';
// Separação entre núcleo e jogo, e encerramento dos temporizadores. Usa os módulos no próprio processo.
const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const rooms = require('../server/core/rooms');
const { addPlayer, attach } = require('../server/core/players');
const { handle, disconnect } = require('../server/core/router');
const { games, defaultGame } = require('../server/games/registry');

const fakeWs = () => ({
  readyState: 1,
  ctx: null,
  msgs: [],
  send(x) { this.msgs.push(JSON.parse(x)); },
  close() {},
  ultimo() { return this.msgs.at(-1); },
});

function montar(rules, ...nomes) {
  const room = rooms.newRoom(rules);
  rules.onRoomCreated(room);
  rooms.rooms.set(room.code, room);
  const ws = nomes.map((nome) => {
    const w = fakeWs();
    const p = addPlayer(room, nome);
    room.hostId ??= p.id;
    attach(w, room, p);
    return w;
  });
  return { room, ws };
}

const jogoFicticio = () => {
  const chamadas = [];
  return {
    chamadas,
    id: 'ficticio',
    minPlayers: 3,
    defaultSettings: () => ({ nivel: 1 }),
    createState: () => ({ toques: 0 }),
    newPlayerState: () => ({ pontos: 0 }),
    onRoomCreated: () => chamadas.push('criada'),
    applySettings: (room, s) => s.nivel && (room.settings.nivel = s.nivel),
    publicState: (room, comum) => ({ players: room.players.map(comum), toques: room.game.toques }),
    startError: () => null,
    start: (room) => ((room.phase = 'final'), chamadas.push('inicio')),
    reset: (room) => ((room.game.toques = 0), chamadas.push('reinicio')),
    actions: { tocar: ({ room }) => room.game.toques++ },
  };
};

describe('núcleo sem o Tapple', () => {
  test('um jogo fictício usa lobby, início, ações e revanche do núcleo', (t) => {
    const jogo = jogoFicticio();
    const { room, ws: [a, b] } = montar(jogo, 'Ana', 'Bia');
    t.after(() => rooms.deleteRoom(room));

    handle(a, { type: 'settings', settings: { nivel: 2, maxPlayers: 4 } });
    assert.deepEqual(a.ultimo().state.settings, { maxPlayers: 4, nivel: 2 });
    handle(a, { type: 'start' });
    assert.equal(a.ultimo().msg, 'São necessários pelo menos 3 jogadores conectados.');
    const c = fakeWs();
    attach(c, room, addPlayer(room, 'Caio'));
    handle(a, { type: 'tocar' });
    assert.equal(room.game.toques, 1);
    handle(a, { type: 'pick', letter: 'A' }); // ação do Tapple não existe neste jogo
    handle(a, { type: 'constructor' });
    assert.equal(room.game.toques, 1);
    handle(b, { type: 'start' }); // não é anfitrião
    handle(a, { type: 'start' });
    handle(a, { type: 'rematch' });
    assert.equal(room.phase, 'lobby');
    assert.deepEqual(jogo.chamadas, ['criada', 'inicio', 'reinicio']);
  });
});

describe('seleção de jogo', () => {
  test('o anfitrião troca de jogo no lobby e volta, mantendo os participantes', (t) => {
    const outro = jogoFicticio();
    games.set(outro.id, outro);
    const { room, ws: [a, b] } = montar(defaultGame, 'Ana', 'Bia');
    t.after(() => {
      games.delete(outro.id);
      rooms.deleteRoom(room);
    });
    handle(a, { type: 'settings', settings: { maxPlayers: 6, turnTime: 20 } });
    assert.equal(a.ultimo().state.gameId, 'tapple');

    handle(a, { type: 'selectGame', gameId: 'ficticio' });
    let s = b.ultimo().state;
    assert.equal(s.gameId, 'ficticio');
    assert.deepEqual(s.settings, { maxPlayers: 6, nivel: 1 });
    assert.deepEqual(s.players.map((p) => p.name), ['Ana', 'Bia']);
    assert.deepEqual(room.players.map((p) => p.game), [{ pontos: 0 }, { pontos: 0 }]);

    handle(a, { type: 'selectGame', gameId: 'tapple' });
    s = a.ultimo().state;
    assert.equal(s.gameId, 'tapple');
    assert.equal(s.settings.turnTime, 10, 'opções do jogo recomeçam');
    assert.ok(s.poolSize > 0 && s.deck.total === s.poolSize);
  });

  test('pedidos inválidos são ignorados', (t) => {
    const outro = jogoFicticio();
    games.set(outro.id, outro);
    const { room, ws: [a, b] } = montar(defaultGame, 'Ana', 'Bia');
    t.after(() => {
      games.delete(outro.id);
      rooms.deleteRoom(room);
    });
    handle(b, { type: 'selectGame', gameId: 'ficticio' }); // não é anfitrião
    const antes = a.msgs.length;
    for (const gameId of ['mimica', '__proto__', 'constructor', undefined, 'tapple']) {
      handle(a, { type: 'selectGame', gameId });
    }
    assert.equal(a.msgs.length, antes);
    handle(a, { type: 'start' });
    handle(a, { type: 'selectGame', gameId: 'ficticio' }); // partida em andamento
    assert.equal(room.rules, defaultGame);
  });
});

describe('encerramento de temporizadores', { concurrency: true }, () => {
  const passouARevelacao = () => new Promise((r) => setTimeout(r, 3400));

  test('apagar a sala no meio da partida cancela o temporizador', async () => {
    const { room, ws: [a] } = montar(defaultGame, 'Ana', 'Bia');
    handle(a, { type: 'start' });
    assert.equal(room.phase, 'reveal');
    assert.ok(room.timer);
    rooms.deleteRoom(room);
    assert.equal(room.timer, null);
    assert.ok(!rooms.rooms.has(room.code));
    const antes = a.msgs.length;
    await passouARevelacao();
    assert.equal(room.phase, 'reveal', 'a partida não avançou');
    assert.equal(a.msgs.length, antes);
  });

  test('a limpeza de sala abandonada encerra a partida', async () => {
    const { room, ws } = montar(defaultGame, 'Ana', 'Bia');
    handle(ws[0], { type: 'start' });
    ws.forEach(disconnect);
    rooms.sweep(Date.now() + 29 * 60 * 1000);
    assert.ok(rooms.rooms.has(room.code));
    rooms.sweep(Date.now() + 31 * 60 * 1000);
    assert.ok(!rooms.rooms.has(room.code));
    assert.equal(room.timer, null);
    await passouARevelacao();
    assert.equal(room.phase, 'reveal');
  });

  test('o último participante a sair do lobby apaga a sala', () => {
    const { room, ws: [a] } = montar(defaultGame, 'Ana');
    handle(a, { type: 'leave' });
    assert.ok(!rooms.rooms.has(room.code));
  });
});

describe('separação dos módulos', () => {
  const raiz = path.join(__dirname, '..', 'server');
  const requires = (arquivo) =>
    [...fs.readFileSync(path.join(raiz, arquivo), 'utf8').matchAll(/require\('([^']+)'\)/g)].map((m) => m[1]);

  test('o núcleo só conhece jogos pelo registro, e só no lobby', () => {
    for (const f of fs.readdirSync(path.join(raiz, 'core'))) {
      const deJogos = requires('core/' + f).filter((r) => r.includes('games'));
      assert.deepEqual(deJogos, f === 'lobby.js' ? ['../games/registry'] : [], f);
    }
  });
  test('o Tapple não depende de salas, lobby nem roteador', () => {
    assert.ok(!requires('games/tapple/index.js').some((r) => /rooms|lobby|router|registry/.test(r)));
  });
  test('os jogos registrados cumprem o contrato', () => {
    assert.deepEqual([...games.keys()], ['tapple', 'persona']);
    for (const jogo of games.values()) {
      assert.equal(typeof jogo.id, 'string');
      assert.ok(Number.isInteger(jogo.minPlayers));
      for (const f of Object.keys(jogoFicticio()).filter((k) => !['chamadas', 'id', 'minPlayers', 'actions'].includes(k))) {
        assert.equal(typeof jogo[f], 'function', f);
      }
      assert.ok(Object.values(jogo.actions).every((f) => typeof f === 'function'));
    }
  });
});
