'use strict';
/*
 * Na Ponta da Língua — servidor
 * HTTP estático + WebSocket. Toda a lógica (turnos, cronômetro, letras, eliminação)
 * vive aqui; os navegadores só exibem o estado e enviam ações.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const { THEMES, CATEGORIES } = require('./themes');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const LETTERS = {
  full: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  easy: 'ABCDEFGHIJLMNOPQRSTUV'.split(''), // sem K, W, X, Y, Z
};
const REVEAL_MS = 3000;
const RESULT_MS = 8000;
const FINAL_DELAY_MS = 6000;
const GRACE_MS = 350; // tolerância de latência no fim do turno
const MAX_ROOMS = 1000;
const MAX_CUSTOM = 40;
const CAT_IDS = CATEGORIES.map((c) => c.id);
const THEME_BY_ID = new Map(THEMES.map((t) => [t.id, t]));

/* ---------------------------------------------------------------- HTTP */
const server = http.createServer((req, res) => {
  let url = '/';
  try {
    url = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    res.writeHead(400);
    return res.end();
  }
  if (url === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    return res.end('ok');
  }
  if (url === '/' || url.startsWith('/sala/')) url = '/index.html';
  const file = path.normalize(path.join(PUBLIC_DIR, url));
  if (!file.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end();
  }
  // fs.readFile lança exceção síncrona (fora do callback) se o caminho tiver byte nulo
  if (file.includes('\0')) {
    res.writeHead(400);
    return res.end();
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Não encontrado');
    }
    const ext = path.extname(file);
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    });
    res.end(data);
  });
});

/* ---------------------------------------------------------------- util */
const rooms = new Map();
const rid = (n) => crypto.randomBytes(n).toString('hex');

function genCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  for (;;) {
    let c = '';
    for (let i = 0; i < 5; i++) c += A[crypto.randomInt(A.length)];
    if (!rooms.has(c)) return c;
  }
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const cleanName = (s) =>
  String(s || '')
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 16);

function newRoom() {
  return {
    code: genCode(),
    hostId: null,
    players: [],
    settings: {
      maxPlayers: 8,
      turnTime: 10,
      lives: 3,
      mode: 'elimination', // 'elimination' | 'rounds'
      rounds: 5,
      letterSet: 'easy',
      categories: [...CAT_IDS],
    },
    custom: [],
    customSeq: 0,
    phase: 'lobby', // lobby | reveal | playing | roundResult | final
    deck: [],
    used: [],
    theme: null,
    usedLetters: [],
    starterId: null,
    turnPlayerId: null,
    turnEndsAt: 0,
    turnSeq: 0,
    revealEndsAt: 0,
    round: 0,
    result: null,
    nextAt: 0,
    timer: null,
    elimCount: 0,
    ranking: [],
    winnerIds: [],
    notice: null,
    lastActive: Date.now(),
  };
}

const getPlayer = (room, id) => room.players.find((p) => p.id === id);
const activePlayers = (room) => room.players.filter((p) => !p.eliminated);

function nextActive(room, afterId) {
  const n = room.players.length;
  const idx = room.players.findIndex((p) => p.id === afterId);
  for (let k = 1; k <= n; k++) {
    const c = room.players[(idx + k + n) % n];
    if (!c.eliminated) return c;
  }
  return null;
}

function setTimer(room, ms, fn) {
  clearTimeout(room.timer);
  room.timer = setTimeout(fn, ms);
}

/* ---------------------------------------------------------------- baralho */
function poolIds(room) {
  return THEMES.filter((t) => room.settings.categories.includes(t.c))
    .map((t) => t.id)
    .concat(room.custom.map((c) => c.id));
}
function getTheme(room, id) {
  return THEME_BY_ID.get(id) || room.custom.find((c) => c.id === id) || null;
}
function rebuildDeck(room, resetUsed) {
  if (resetUsed) room.used = [];
  room.deck = shuffle(poolIds(room).filter((id) => !room.used.includes(id)));
}

/* ---------------------------------------------------------------- estado público */
function publicState(room) {
  const s = room.settings;
  const theme = room.phase !== 'lobby' && room.theme ? getTheme(room, room.theme) : null;
  return {
    code: room.code,
    phase: room.phase,
    hostId: room.hostId,
    now: Date.now(),
    settings: s,
    categories: CATEGORIES,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      connected: p.connected,
      penalties: p.penalties,
      eliminated: p.eliminated,
      lives: Math.max(0, s.lives - p.penalties),
    })),
    letters: LETTERS[s.letterSet],
    usedLetters: room.usedLetters,
    theme: theme ? { t: theme.t, e: theme.e } : null,
    round: room.round,
    totalRounds: s.mode === 'rounds' ? s.rounds : null,
    turnPlayerId: room.turnPlayerId,
    turnEndsAt: room.turnEndsAt,
    revealEndsAt: room.revealEndsAt,
    result: room.result,
    nextAt: room.nextAt,
    deck: {
      remaining: room.deck.length,
      total: room.deck.length + room.used.length,
      used: room.used
        .map((id) => getTheme(room, id))
        .filter(Boolean)
        .map((t) => ({ t: t.t, e: t.e })),
    },
    custom: room.custom.map((c) => ({ id: c.id, t: c.t })),
    poolSize: poolIds(room).length,
    ranking: room.ranking,
    winnerIds: room.winnerIds,
    notice: room.notice,
  };
}

function send(ws, obj) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj));
}
function broadcast(room) {
  const payload = JSON.stringify({ type: 'state', state: publicState(room) });
  for (const p of room.players) {
    if (p.ws && p.ws.readyState === 1) p.ws.send(payload);
  }
}

/* ---------------------------------------------------------------- fluxo do jogo */
function startRound(room) {
  const active = activePlayers(room);
  if (active.length < 1) return finishGame(room);
  room.round += 1;
  room.notice = null;
  if (!room.deck.length) {
    rebuildDeck(room, true);
    room.notice = 'Todos os temas foram usados — baralho embaralhado!';
  }
  const id = room.deck.shift();
  room.used.push(id);
  room.theme = id;
  room.usedLetters = [];
  room.result = null;
  room.nextAt = 0;

  let starter;
  if (!room.starterId || !getPlayer(room, room.starterId)) starter = active[0];
  else starter = nextActive(room, room.starterId);
  room.starterId = starter.id;

  room.phase = 'reveal';
  room.turnPlayerId = starter.id;
  room.turnEndsAt = 0;
  room.revealEndsAt = Date.now() + REVEAL_MS;
  broadcast(room);
  setTimer(room, REVEAL_MS, () => {
    if (room.phase !== 'reveal') return;
    room.phase = 'playing';
    startTurn(room, room.turnPlayerId);
  });
}

function startTurn(room, pid) {
  const ms = room.settings.turnTime * 1000;
  room.turnPlayerId = pid;
  room.turnEndsAt = Date.now() + ms;
  room.turnSeq += 1;
  const seq = room.turnSeq;
  broadcast(room);
  setTimer(room, ms + GRACE_MS, () => {
    if (room.phase === 'playing' && room.turnSeq === seq && room.turnPlayerId === pid) {
      endRound(room, pid, 'timeout');
    }
  });
}

function endRound(room, loserId, reason) {
  clearTimeout(room.timer);
  room.phase = 'roundResult';
  const s = room.settings;
  let eliminated = false;
  if (loserId) {
    const p = getPlayer(room, loserId);
    p.penalties += 1;
    if (s.mode === 'elimination' && p.penalties >= s.lives) {
      p.eliminated = true;
      p.elimOrder = ++room.elimCount;
      eliminated = true;
    }
  }
  const over =
    s.mode === 'elimination' ? activePlayers(room).length <= 1 : room.round >= s.rounds;
  room.result = {
    loserId: loserId || null,
    reason,
    eliminated,
    lettersUsed: room.usedLetters.length,
    final: over,
  };
  const wait = over ? FINAL_DELAY_MS : RESULT_MS;
  room.nextAt = Date.now() + wait;
  broadcast(room);
  setTimer(room, wait, () => advance(room));
}

function advance(room) {
  if (room.phase !== 'roundResult') return;
  if (room.result && room.result.final) finishGame(room);
  else startRound(room);
}

function finishGame(room) {
  clearTimeout(room.timer);
  room.phase = 'final';
  room.turnPlayerId = null;
  room.turnEndsAt = 0;
  room.nextAt = 0;
  const s = room.settings;
  const list = room.players.map((p) => ({
    id: p.id,
    name: p.name,
    color: p.color,
    penalties: p.penalties,
    eliminated: p.eliminated,
    elimOrder: p.elimOrder || 0,
  }));
  if (s.mode === 'elimination') {
    list.sort((a, b) => {
      if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
      if (!a.eliminated) return a.penalties - b.penalties;
      return b.elimOrder - a.elimOrder;
    });
    list.forEach((x, i) => (x.place = i + 1));
    room.winnerIds = list.length && !list[0].eliminated ? [list[0].id] : [];
  } else {
    list.sort((a, b) => a.penalties - b.penalties);
    let place = 0;
    list.forEach((x, i) => {
      if (i === 0 || x.penalties !== list[i - 1].penalties) place = i + 1;
      x.place = place;
    });
    const min = list.length ? list[0].penalties : 0;
    room.winnerIds = list.filter((x) => x.penalties === min).map((x) => x.id);
  }
  room.ranking = list;
  broadcast(room);
}

function resetToLobby(room) {
  clearTimeout(room.timer);
  room.players = room.players.filter((p) => p.connected);
  for (const p of room.players) {
    p.penalties = 0;
    p.eliminated = false;
    p.elimOrder = 0;
  }
  room.phase = 'lobby';
  room.round = 0;
  room.theme = null;
  room.usedLetters = [];
  room.result = null;
  room.starterId = null;
  room.turnPlayerId = null;
  room.turnEndsAt = 0;
  room.nextAt = 0;
  room.elimCount = 0;
  room.ranking = [];
  room.winnerIds = [];
  room.notice = null;
  rebuildDeck(room, true);
  ensureHost(room);
  broadcast(room);
}

/* ---------------------------------------------------------------- jogadores */
function ensureHost(room) {
  const h = getPlayer(room, room.hostId);
  if (!h || !h.connected) {
    const n = room.players.find((p) => p.connected);
    if (n) room.hostId = n.id;
  }
}

function addPlayer(room, name) {
  const taken = new Set(room.players.map((p) => p.color));
  let color = 0;
  while (taken.has(color) && color < 10) color++;
  if (color >= 10) color = room.players.length % 10;
  const p = {
    id: rid(4),
    token: rid(16),
    name,
    color,
    connected: false,
    ws: null,
    penalties: 0,
    eliminated: false,
    elimOrder: 0,
    lastSeen: Date.now(),
  };
  room.players.push(p);
  return p;
}

function removePlayer(room, id) {
  room.players = room.players.filter((p) => p.id !== id);
  if (!room.players.length) {
    clearTimeout(room.timer);
    rooms.delete(room.code);
    return;
  }
  ensureHost(room);
  if (!getPlayer(room, room.hostId)) room.hostId = room.players[0].id;
}

function attach(ws, room, player) {
  if (player.ws && player.ws !== ws) {
    const old = player.ws;
    old.ctx = null;
    try {
      old.close(4000, 'replaced');
    } catch {}
  }
  player.ws = ws;
  player.connected = true;
  player.lastSeen = Date.now();
  ws.ctx = { room, player };
  room.lastActive = Date.now();
}

function sendJoined(ws, room, player) {
  send(ws, { type: 'joined', code: room.code, playerId: player.id, token: player.token });
}

/* ---------------------------------------------------------------- mensagens */
function doCreate(ws, msg) {
  if (rooms.size >= MAX_ROOMS) return send(ws, { type: 'error', msg: 'Servidor cheio, tente em instantes.' });
  const name = cleanName(msg.name);
  if (!name) return send(ws, { type: 'error', msg: 'Digite seu nome.' });
  const room = newRoom();
  rebuildDeck(room, true);
  const p = addPlayer(room, name);
  room.hostId = p.id;
  rooms.set(room.code, room);
  attach(ws, room, p);
  sendJoined(ws, room, p);
  broadcast(room);
}

function doJoin(ws, msg) {
  const code = String(msg.code || '').trim().toUpperCase();
  const room = rooms.get(code);
  if (!room) return send(ws, { type: 'error', code: 'no_room', msg: 'Sala não encontrada. Confira o link.' });
  const name = cleanName(msg.name);
  if (!name) return send(ws, { type: 'error', msg: 'Digite seu nome.' });
  const same = room.players.find((p) => p.name.toLowerCase() === name.toLowerCase());
  if (same) {
    if (same.connected) return send(ws, { type: 'error', msg: 'Esse nome já está em uso na sala.' });
    attach(ws, room, same); // retomada pelo nome (ex.: limpou o navegador)
    ensureHost(room);
    sendJoined(ws, room, same);
    return broadcast(room);
  }
  if (room.phase !== 'lobby') return send(ws, { type: 'error', msg: 'A partida já começou.' });
  if (room.players.length >= room.settings.maxPlayers) return send(ws, { type: 'error', msg: 'A sala está cheia.' });
  const p = addPlayer(room, name);
  attach(ws, room, p);
  sendJoined(ws, room, p);
  broadcast(room);
}

function doRejoin(ws, msg) {
  const code = String(msg.code || '').trim().toUpperCase();
  const room = rooms.get(code);
  if (!room) return send(ws, { type: 'error', code: 'no_room', msg: 'Essa sala não existe mais.' });
  const p = room.players.find((x) => x.token === msg.token);
  if (!p) return send(ws, { type: 'error', code: 'bad_token', msg: 'Entre novamente com seu nome.' });
  attach(ws, room, p);
  ensureHost(room);
  sendJoined(ws, room, p);
  broadcast(room);
}

function handle(ws, msg) {
  switch (msg.type) {
    case 'ping':
      return send(ws, { type: 'pong', t: msg.t, now: Date.now() });
    case 'create':
      return doCreate(ws, msg);
    case 'join':
      return doJoin(ws, msg);
    case 'rejoin':
      return doRejoin(ws, msg);
  }
  const ctx = ws.ctx;
  if (!ctx) return send(ws, { type: 'error', code: 'no_session', msg: 'Sessão não encontrada.' });
  const { room, player } = ctx;
  room.lastActive = Date.now();
  const isHost = room.hostId === player.id;
  const st = room.settings;

  switch (msg.type) {
    case 'pick': {
      if (room.phase !== 'playing' || room.turnPlayerId !== player.id) return;
      if (Date.now() > room.turnEndsAt + GRACE_MS) return;
      const l = String(msg.letter || '').toUpperCase();
      if (!LETTERS[st.letterSet].includes(l)) return;
      if (room.usedLetters.some((u) => u.l === l)) return;
      room.usedLetters.push({ l, by: player.id });
      if (room.usedLetters.length >= LETTERS[st.letterSet].length) return endRound(room, null, 'allLetters');
      return startTurn(room, nextActive(room, player.id).id);
    }
    case 'settings': {
      if (!isHost || room.phase !== 'lobby') return;
      const s = msg.settings || {};
      if ([5, 10, 15, 20].includes(s.turnTime)) st.turnTime = s.turnTime;
      if ([2, 3, 5].includes(s.lives)) st.lives = s.lives;
      if (['elimination', 'rounds'].includes(s.mode)) st.mode = s.mode;
      if ([3, 5, 8, 10, 15].includes(s.rounds)) st.rounds = s.rounds;
      if (['easy', 'full'].includes(s.letterSet)) st.letterSet = s.letterSet;
      if (Number.isInteger(s.maxPlayers) && s.maxPlayers >= 2 && s.maxPlayers <= 12) {
        st.maxPlayers = Math.max(s.maxPlayers, room.players.length);
      }
      if (Array.isArray(s.categories)) {
        st.categories = CAT_IDS.filter((id) => s.categories.includes(id));
        rebuildDeck(room, true);
      }
      return broadcast(room);
    }
    case 'move': {
      if (!isHost || room.phase !== 'lobby') return;
      const i = room.players.findIndex((p) => p.id === msg.id);
      const j = i + (msg.dir < 0 ? -1 : 1);
      if (i < 0 || j < 0 || j >= room.players.length) return;
      [room.players[i], room.players[j]] = [room.players[j], room.players[i]];
      return broadcast(room);
    }
    case 'shuffleOrder': {
      if (!isHost || room.phase !== 'lobby') return;
      shuffle(room.players);
      return broadcast(room);
    }
    case 'kick': {
      if (!isHost || room.phase !== 'lobby' || msg.id === player.id) return;
      const t = getPlayer(room, msg.id);
      if (!t) return;
      if (t.ws) {
        send(t.ws, { type: 'kicked' });
        t.ws.ctx = null;
      }
      removePlayer(room, t.id);
      return broadcast(room);
    }
    case 'addTheme': {
      if (!isHost || !['lobby', 'roundResult'].includes(room.phase)) return;
      const text = cleanName(String(msg.text || '').slice(0, 60)).slice(0, 48);
      if (!text || room.custom.length >= MAX_CUSTOM) return;
      const id = 'c' + ++room.customSeq;
      room.custom.push({ id, t: text, e: '✨' });
      room.deck.splice(crypto.randomInt(room.deck.length + 1), 0, id);
      return broadcast(room);
    }
    case 'removeTheme': {
      if (!isHost || room.phase !== 'lobby') return;
      room.custom = room.custom.filter((c) => c.id !== msg.id);
      room.deck = room.deck.filter((i) => i !== msg.id);
      room.used = room.used.filter((i) => i !== msg.id);
      return broadcast(room);
    }
    case 'start': {
      if (!isHost || room.phase !== 'lobby') return;
      room.players = room.players.filter((p) => p.connected);
      if (room.players.length < 2) return send(ws, { type: 'error', msg: 'São necessários pelo menos 2 jogadores conectados.' });
      if (!poolIds(room).length) return send(ws, { type: 'error', msg: 'Ative pelo menos uma categoria de temas.' });
      for (const p of room.players) {
        p.penalties = 0;
        p.eliminated = false;
        p.elimOrder = 0;
      }
      room.round = 0;
      room.elimCount = 0;
      room.starterId = null;
      room.ranking = [];
      room.winnerIds = [];
      rebuildDeck(room, true);
      return startRound(room);
    }
    case 'next': {
      if (!isHost || room.phase !== 'roundResult') return;
      return advance(room);
    }
    case 'reshuffle': {
      if (!isHost || !['lobby', 'roundResult'].includes(room.phase)) return;
      rebuildDeck(room, true);
      if (room.phase !== 'lobby' && room.theme) {
        room.used = [room.theme];
        room.deck = room.deck.filter((i) => i !== room.theme);
      }
      room.notice = 'Baralho embaralhado!';
      return broadcast(room);
    }
    case 'rematch': {
      if (!isHost || room.phase !== 'final') return;
      return resetToLobby(room);
    }
    case 'leave': {
      ws.ctx = null;
      if (room.phase === 'lobby') {
        removePlayer(room, player.id);
        if (rooms.has(room.code)) broadcast(room);
      } else {
        player.connected = false;
        player.ws = null;
        player.lastSeen = Date.now();
        ensureHost(room);
        broadcast(room);
      }
      return;
    }
  }
}

function onClose(ws) {
  const ctx = ws.ctx;
  if (!ctx) return;
  const { room, player } = ctx;
  if (player.ws !== ws) return;
  player.connected = false;
  player.ws = null;
  player.lastSeen = Date.now();
  room.lastActive = Date.now();
  ensureHost(room);
  broadcast(room);
}

/* ---------------------------------------------------------------- WebSocket */
const wss = new WebSocketServer({ server, maxPayload: 4096 });
wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.ctx = null;
  ws.winStart = Date.now();
  ws.cnt = 0;
  ws.on('pong', () => (ws.isAlive = true));
  ws.on('message', (raw) => {
    const now = Date.now();
    if (now - ws.winStart > 1000) {
      ws.winStart = now;
      ws.cnt = 0;
    }
    if (++ws.cnt > 30) return;
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;
    try {
      handle(ws, msg);
    } catch (e) {
      console.error('erro ao tratar mensagem', e);
    }
  });
  ws.on('close', () => onClose(ws));
  ws.on('error', () => {});
});

// heartbeat: evita que proxies derrubem conexões ociosas
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      ws.terminate();
      continue;
    }
    ws.isAlive = false;
    try {
      ws.ping();
    } catch {}
  }
}, 25000);

// limpeza: remove quem sumiu da sala de espera e salas abandonadas
setInterval(() => {
  const now = Date.now();
  for (const [, room] of rooms) {
    if (room.phase === 'lobby') {
      let changed = false;
      for (const p of [...room.players]) {
        if (!p.connected && now - p.lastSeen > 45000) {
          removePlayer(room, p.id);
          changed = true;
        }
      }
      if (changed && rooms.has(room.code)) broadcast(room);
    }
    if (rooms.has(room.code) && !room.players.some((p) => p.connected) && now - room.lastActive > 30 * 60 * 1000) {
      clearTimeout(room.timer);
      rooms.delete(room.code);
    }
  }
}, 5000);

server.listen(PORT, () => console.log(`Na Ponta da Língua rodando na porta ${PORT}`));

module.exports = { server };
