'use strict';
const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./support/harness');
const { THEMES, CATEGORIES } = require('../themes');

let srv;
before(async () => (srv = await h.iniciarServidor()));
after(async () => srv.parar());

describe('HTTP', () => {
  test('/health responde ok', async () => {
    const r = await fetch(srv.url + '/health');
    assert.equal(r.status, 200);
    assert.equal(await r.text(), 'ok');
  });
  test('/ e /sala/CODIGO entregam o index.html sem cache', async () => {
    const corpos = [];
    for (const u of ['/', '/sala/ABCDE']) {
      const r = await fetch(srv.url + u);
      assert.equal(r.status, 200);
      assert.match(r.headers.get('content-type'), /text\/html/);
      assert.equal(r.headers.get('cache-control'), 'no-cache');
      corpos.push(await r.text());
    }
    assert.equal(corpos[0], corpos[1]);
  });
  test('arquivo inexistente e tentativa de sair de public/ não vazam arquivos', async () => {
    assert.equal((await fetch(srv.url + '/nada.js')).status, 404);
    const r = await fetch(srv.url + '/..%2Fserver.js');
    assert.ok([403, 404].includes(r.status));
  });
});

describe('criação e entrada', () => {
  test('criar sala: código, anfitrião e configurações padrão', async () => {
    const [a] = await h.sala(srv, 'Ana');
    const s = a.state;
    assert.match(a.code, /^[A-HJ-NP-Z]{5}$/);
    assert.ok(a.token && a.id);
    assert.equal(s.hostId, a.id);
    assert.equal(s.phase, 'lobby');
    assert.deepEqual(s.settings, {
      maxPlayers: 8, turnTime: 10, lives: 3, mode: 'elimination', rounds: 5,
      letterSet: 'easy', categories: CATEGORIES.map((c) => c.id),
    });
    assert.equal(s.poolSize, THEMES.length);
    assert.equal(s.letters.join(''), 'ABCDEFGHIJLMNOPQRSTUV');
  });
  test('o estado público não expõe tokens', async () => {
    const [a, b] = await h.sala(srv, 'Ana', 'Bia');
    const texto = JSON.stringify(a.state);
    assert.ok(!texto.includes(a.token) && !texto.includes(b.token));
  });
  test('nome vazio é recusado; nome é limpo e limitado a 16', async () => {
    const c = await h.conectar(srv);
    const [e] = await c.enviar({ type: 'create', name: ' <> ' });
    assert.equal(e.msg, 'Digite seu nome.');
    c.send({ type: 'create', name: '  <b>Maria    Fernanda da Silva</b> ' });
    const s = await c.ate((x) => x.players.length === 1, 'sala');
    assert.equal(s.players[0].name, 'bMaria Fernanda ');
  });
  test('entrada com código em minúsculas; lista atualiza para todos', async () => {
    const [a] = await h.sala(srv, 'Ana');
    const b = await h.conectar(srv);
    b.send({ type: 'join', code: a.code.toLowerCase(), name: 'Bia' });
    await a.ate((s) => s.players.length === 2, 'lista');
    assert.deepEqual(a.state.players.map((p) => p.name), ['Ana', 'Bia']);
    assert.notEqual(a.state.players[0].color, a.state.players[1].color);
  });
  test('sala inexistente, nome repetido e sala cheia são recusados', async () => {
    const [a] = await h.sala(srv, 'Ana', 'Bia');
    await h.configurar(a, { maxPlayers: 2 });
    const c = await h.conectar(srv);
    const [e1] = await c.enviar({ type: 'join', code: 'IIIII', name: 'Caio' });
    assert.equal(e1.code, 'no_room');
    const [e2] = await c.enviar({ type: 'join', code: a.code, name: 'ANA' });
    assert.equal(e2.msg, 'Esse nome já está em uso na sala.');
    const [e3] = await c.enviar({ type: 'join', code: a.code, name: 'Caio' });
    assert.equal(e3.msg, 'A sala está cheia.');
  });
  test('depois do início, um nome novo não entra', async () => {
    const [a] = await h.sala(srv, 'Ana', 'Bia');
    await h.iniciar(a);
    const c = await h.conectar(srv);
    const [e] = await c.enviar({ type: 'join', code: a.code, name: 'Caio' });
    assert.equal(e.msg, 'A partida já começou.');
  });
  test('salas são independentes', async () => {
    const [a] = await h.sala(srv, 'Ana');
    const [b] = await h.sala(srv, 'Ana');
    assert.notEqual(a.code, b.code);
    await h.configurar(a, { turnTime: 20 });
    await b.sincronizar();
    assert.equal(b.state.settings.turnTime, 10);
  });
});

describe('lobby e anfitrião', () => {
  test('configurações: valores válidos aplicados, inválidos ignorados', async () => {
    const [a, , c] = await h.sala(srv, 'Ana', 'Bia', 'Caio');
    await h.configurar(a, { turnTime: 15, lives: 5, mode: 'rounds', rounds: 8, letterSet: 'full' });
    await c.ate((s) => s.settings.turnTime === 15, 'configuração nos demais');
    const antes = a.state.settings;
    await a.enviar({ type: 'settings', settings: { turnTime: 7, lives: 9, mode: 'x', rounds: 4, letterSet: 'y', maxPlayers: 13 } });
    assert.deepEqual(a.state.settings, antes);
    await a.enviar({ type: 'settings', settings: { maxPlayers: 2 } });
    assert.equal(a.state.settings.maxPlayers, 3, 'não fica abaixo de quem já está na sala');
  });
  test('quem não é anfitrião não altera nada', async () => {
    const [a, b] = await h.sala(srv, 'Ana', 'Bia');
    await a.enviar({ type: 'addTheme', text: 'Frutas' });
    await b.sincronizar();
    const foto = () => JSON.stringify({ ...a.state, now: 0 });
    const antes = foto();
    for (const m of [
      { type: 'settings', settings: { turnTime: 20 } },
      { type: 'move', id: b.id, dir: -1 },
      { type: 'shuffleOrder' },
      { type: 'kick', id: a.id },
      { type: 'addTheme', text: 'Cores' },
      { type: 'removeTheme', id: a.state.custom[0].id },
      { type: 'reshuffle' },
      { type: 'start' },
      { type: 'next' },
      { type: 'rematch' },
    ]) {
      if (m.type === 'reshuffle') await new Promise((r) => setTimeout(r, 1100)); // limite de mensagens/s
      assert.deepEqual(await b.enviar(m), [], m.type);
    }
    await a.sincronizar();
    assert.equal(foto(), antes);
  });
  test('reordenar e sortear a ordem', async () => {
    const [a, b, c] = await h.sala(srv, 'Ana', 'Bia', 'Caio');
    const nomes = () => a.state.players.map((p) => p.name);
    await a.enviar({ type: 'move', id: c.id, dir: -1 });
    assert.deepEqual(nomes(), ['Ana', 'Caio', 'Bia']);
    await a.enviar({ type: 'move', id: a.id, dir: -1 });
    assert.deepEqual(nomes(), ['Ana', 'Caio', 'Bia']);
    await a.enviar({ type: 'shuffleOrder' });
    assert.deepEqual(a.state.players.map((p) => p.id).sort(), [a.id, b.id, c.id].sort());
  });
  test('remover jogador: avisa o removido e invalida o token', async () => {
    const [a, b] = await h.sala(srv, 'Ana', 'Bia');
    await a.enviar({ type: 'kick', id: b.id });
    assert.equal(a.state.players.length, 1);
    await b.esperar(() => b.msgs.some((m) => m.type === 'kicked'), 'aviso');
    const c = await h.conectar(srv);
    const [e] = await c.enviar({ type: 'rejoin', code: a.code, token: b.token });
    assert.equal(e.code, 'bad_token');
  });
  test('temas próprios, categorias e início sem cartas', async () => {
    const [a] = await h.sala(srv, 'Ana', 'Bia');
    await h.configurar(a, { categories: [] });
    assert.equal(a.state.poolSize, 0);
    const [e] = await a.enviar({ type: 'start' });
    assert.equal(e.msg, 'Ative pelo menos uma categoria de temas.');
    await a.enviar({ type: 'addTheme', text: 'Frutas' });
    assert.deepEqual(a.state.custom.map((t) => t.t), ['Frutas']);
    assert.equal(a.state.poolSize, 1);
    await a.enviar({ type: 'removeTheme', id: a.state.custom[0].id });
    assert.equal(a.state.poolSize, 0);
  });
  test('limite de 40 temas próprios', async () => {
    const [a] = await h.sala(srv, 'Ana');
    for (let i = 0; i < 41; i++) {
      if (i && i % 9 === 0) await new Promise((r) => setTimeout(r, 1100)); // limite de mensagens/s
      await a.enviar({ type: 'addTheme', text: 'Tema ' + i });
    }
    assert.equal(a.state.custom.length, 40);
  });
  test('não inicia com menos de 2 conectados', async () => {
    const [a] = await h.sala(srv, 'Ana');
    const [e] = await a.enviar({ type: 'start' });
    assert.equal(e.msg, 'São necessários pelo menos 2 jogadores conectados.');
  });
  test('sair no lobby remove o jogador e passa o anfitrião', async () => {
    const [a, b] = await h.sala(srv, 'Ana', 'Bia');
    a.send({ type: 'leave' });
    const s = await b.ate((x) => x.players.length === 1, 'saída');
    assert.equal(s.hostId, b.id);
  });
});

describe('proteções de protocolo', () => {
  test('JSON inválido é ignorado e ação sem sessão é recusada', async () => {
    const c = await h.conectar(srv);
    assert.deepEqual(await c.enviar('{quebrado'), []);
    const [e] = await c.enviar({ type: 'pick', letter: 'A' });
    assert.equal(e.code, 'no_session');
  });
  test('mais de 30 mensagens por segundo são descartadas', async () => {
    const c = await h.conectar(srv);
    for (let i = 0; i < 60; i++) c.send({ type: 'ping', t: i });
    await new Promise((r) => setTimeout(r, 500));
    assert.equal(c.msgs.filter((m) => m.type === 'pong').length, 30);
  });
  test('mensagem acima de 4 KB encerra a conexão', async () => {
    const c = await h.conectar(srv);
    c.send({ type: 'create', name: 'x'.repeat(5000) });
    assert.equal(await c.fechado, 1009);
  });
});
