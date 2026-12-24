'use strict';
/*
 * Tapple ("Na Ponta da Língua"): turnos, letras, baralho, eliminação e classificação.
 *
 * Contrato usado pelo núcleo:
 *   id, minPlayers
 *   defaultSettings()            opções do jogo somadas a room.settings
 *   createState()                estado inicial de room.game
 *   newPlayerState()             estado inicial de player.game
 *   onRoomCreated(room)
 *   applySettings(room, pedido)  valida e aplica as opções do jogo
 *   publicState(room, corePlayer) parte do jogo no estado enviado aos navegadores
 *   startError(room)             mensagem que impede o início, ou null
 *   start(room)
 *   reset(room)                  volta ao lobby
 *   actions                      { tipoDeMensagem(ctx, msg) }
 */
const crypto = require('crypto');
const { THEMES, CATEGORIES } = require('./themes');
const { shuffle, cleanName } = require('../../core/util');
const { setTimer, clearTimer } = require('../../core/timers');
const { getPlayer } = require('../../core/players');
const { broadcast } = require('../../core/broadcast');

const LETTERS = {
  full: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  easy: 'ABCDEFGHIJLMNOPQRSTUV'.split(''), // sem K, W, X, Y, Z
};
const REVEAL_MS = 3000;
const RESULT_MS = 8000;
const FINAL_DELAY_MS = 6000;
const GRACE_MS = 350; // tolerância de latência no fim do turno
const MAX_CUSTOM = 40;
const CAT_IDS = CATEGORIES.map((c) => c.id);
const THEME_BY_ID = new Map(THEMES.map((t) => [t.id, t]));

/* ---------------------------------------------------------------- estado */
const defaultSettings = () => ({
  turnTime: 10,
  lives: 3,
  mode: 'elimination', // 'elimination' | 'rounds'
  rounds: 5,
  letterSet: 'easy',
  categories: [...CAT_IDS],
});

const createState = () => ({
  custom: [],
  customSeq: 0,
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
  elimCount: 0,
  ranking: [],
  winnerIds: [],
  notice: null,
});

const newPlayerState = () => ({ penalties: 0, eliminated: false, elimOrder: 0 });

const activePlayers = (room) => room.players.filter((p) => !p.game.eliminated);

function nextActive(room, afterId) {
  const n = room.players.length;
  const idx = room.players.findIndex((p) => p.id === afterId);
  for (let k = 1; k <= n; k++) {
    const c = room.players[(idx + k + n) % n];
    if (!c.game.eliminated) return c;
  }
  return null;
}

/* ---------------------------------------------------------------- baralho */
function poolIds(room) {
  return THEMES.filter((t) => room.settings.categories.includes(t.c))
    .map((t) => t.id)
    .concat(room.game.custom.map((c) => c.id));
}
function getTheme(room, id) {
  return THEME_BY_ID.get(id) || room.game.custom.find((c) => c.id === id) || null;
}
function rebuildDeck(room, resetUsed) {
  const g = room.game;
  if (resetUsed) g.used = [];
  g.deck = shuffle(poolIds(room).filter((id) => !g.used.includes(id)));
}

/* ---------------------------------------------------------------- estado público */
function publicState(room, corePlayer) {
  const s = room.settings;
  const g = room.game;
  const theme = room.phase !== 'lobby' && g.theme ? getTheme(room, g.theme) : null;
  return {
    categories: CATEGORIES,
    players: room.players.map((p) => ({
      ...corePlayer(p),
      penalties: p.game.penalties,
      eliminated: p.game.eliminated,
      lives: Math.max(0, s.lives - p.game.penalties),
    })),
    letters: LETTERS[s.letterSet],
    usedLetters: g.usedLetters,
    theme: theme ? { t: theme.t, e: theme.e } : null,
    round: g.round,
    totalRounds: s.mode === 'rounds' ? s.rounds : null,
    turnPlayerId: g.turnPlayerId,
    turnEndsAt: g.turnEndsAt,
    revealEndsAt: g.revealEndsAt,
    result: g.result,
    nextAt: g.nextAt,
    deck: {
      remaining: g.deck.length,
      total: g.deck.length + g.used.length,
      used: g.used
        .map((id) => getTheme(room, id))
        .filter(Boolean)
        .map((t) => ({ t: t.t, e: t.e })),
    },
    custom: g.custom.map((c) => ({ id: c.id, t: c.t })),
    poolSize: poolIds(room).length,
    ranking: g.ranking,
    winnerIds: g.winnerIds,
    notice: g.notice,
  };
}

/* ---------------------------------------------------------------- fluxo */
function startRound(room) {
  const g = room.game;
  const active = activePlayers(room);
  if (active.length < 1) return finishGame(room);
  g.round += 1;
  g.notice = null;
  if (!g.deck.length) {
    rebuildDeck(room, true);
    g.notice = 'Todos os temas foram usados — baralho embaralhado!';
  }
  const id = g.deck.shift();
  g.used.push(id);
  g.theme = id;
  g.usedLetters = [];
  g.result = null;
  g.nextAt = 0;

  let starter;
  if (!g.starterId || !getPlayer(room, g.starterId)) starter = active[0];
  else starter = nextActive(room, g.starterId);
  g.starterId = starter.id;

  room.phase = 'reveal';
  g.turnPlayerId = starter.id;
  g.turnEndsAt = 0;
  g.revealEndsAt = Date.now() + REVEAL_MS;
  broadcast(room);
  setTimer(room, REVEAL_MS, () => {
    if (room.phase !== 'reveal') return;
    room.phase = 'playing';
    startTurn(room, g.turnPlayerId);
  });
}

function startTurn(room, pid) {
  const g = room.game;
  const ms = room.settings.turnTime * 1000;
  g.turnPlayerId = pid;
  g.turnEndsAt = Date.now() + ms;
  g.turnSeq += 1;
  const seq = g.turnSeq;
  broadcast(room);
  setTimer(room, ms + GRACE_MS, () => {
    if (room.phase === 'playing' && g.turnSeq === seq && g.turnPlayerId === pid) {
      endRound(room, pid, 'timeout');
    }
  });
}

function endRound(room, loserId, reason) {
  const g = room.game;
  clearTimer(room);
  room.phase = 'roundResult';
  const s = room.settings;
  let eliminated = false;
  if (loserId) {
    const p = getPlayer(room, loserId);
    p.game.penalties += 1;
    if (s.mode === 'elimination' && p.game.penalties >= s.lives) {
      p.game.eliminated = true;
      p.game.elimOrder = ++g.elimCount;
      eliminated = true;
    }
  }
  const over =
    s.mode === 'elimination' ? activePlayers(room).length <= 1 : g.round >= s.rounds;
  g.result = {
    loserId: loserId || null,
    reason,
    eliminated,
    lettersUsed: g.usedLetters.length,
    final: over,
  };
  const wait = over ? FINAL_DELAY_MS : RESULT_MS;
  g.nextAt = Date.now() + wait;
  broadcast(room);
  setTimer(room, wait, () => advance(room));
}

function advance(room) {
  if (room.phase !== 'roundResult') return;
  if (room.game.result && room.game.result.final) finishGame(room);
  else startRound(room);
}

function finishGame(room) {
  const g = room.game;
  clearTimer(room);
  room.phase = 'final';
  g.turnPlayerId = null;
  g.turnEndsAt = 0;
  g.nextAt = 0;
  const s = room.settings;
  const list = room.players.map((p) => ({
    id: p.id,
    name: p.name,
    color: p.color,
    penalties: p.game.penalties,
    eliminated: p.game.eliminated,
    elimOrder: p.game.elimOrder || 0,
  }));
  if (s.mode === 'elimination') {
    list.sort((a, b) => {
      if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
      if (!a.eliminated) return a.penalties - b.penalties;
      return b.elimOrder - a.elimOrder;
    });
    list.forEach((x, i) => (x.place = i + 1));
    g.winnerIds = list.length && !list[0].eliminated ? [list[0].id] : [];
  } else {
    list.sort((a, b) => a.penalties - b.penalties);
    let place = 0;
    list.forEach((x, i) => {
      if (i === 0 || x.penalties !== list[i - 1].penalties) place = i + 1;
      x.place = place;
    });
    const min = list.length ? list[0].penalties : 0;
    g.winnerIds = list.filter((x) => x.penalties === min).map((x) => x.id);
  }
  g.ranking = list;
  broadcast(room);
}

/* ---------------------------------------------------------------- ganchos do núcleo */
const onRoomCreated = (room) => rebuildDeck(room, true);

function applySettings(room, s) {
  const st = room.settings;
  if ([5, 10, 15, 20].includes(s.turnTime)) st.turnTime = s.turnTime;
  if ([2, 3, 5].includes(s.lives)) st.lives = s.lives;
  if (['elimination', 'rounds'].includes(s.mode)) st.mode = s.mode;
  if ([3, 5, 8, 10, 15].includes(s.rounds)) st.rounds = s.rounds;
  if (['easy', 'full'].includes(s.letterSet)) st.letterSet = s.letterSet;
  if (Array.isArray(s.categories)) {
    st.categories = CAT_IDS.filter((id) => s.categories.includes(id));
    rebuildDeck(room, true);
  }
}

const startError = (room) => (poolIds(room).length ? null : 'Ative pelo menos uma categoria de temas.');

function start(room) {
  const g = room.game;
  for (const p of room.players) p.game = newPlayerState();
  g.round = 0;
  g.elimCount = 0;
  g.starterId = null;
  g.ranking = [];
  g.winnerIds = [];
  rebuildDeck(room, true);
  startRound(room);
}

function reset(room) {
  const g = room.game;
  for (const p of room.players) p.game = newPlayerState();
  g.round = 0;
  g.theme = null;
  g.usedLetters = [];
  g.result = null;
  g.starterId = null;
  g.turnPlayerId = null;
  g.turnEndsAt = 0;
  g.nextAt = 0;
  g.elimCount = 0;
  g.ranking = [];
  g.winnerIds = [];
  g.notice = null;
  rebuildDeck(room, true);
}

/* ---------------------------------------------------------------- ações */
const actions = {
  pick({ room, player }, msg) {
    const g = room.game;
    const st = room.settings;
    if (room.phase !== 'playing' || g.turnPlayerId !== player.id) return;
    if (Date.now() > g.turnEndsAt + GRACE_MS) return;
    const l = String(msg.letter || '').toUpperCase();
    if (!LETTERS[st.letterSet].includes(l)) return;
    if (g.usedLetters.some((u) => u.l === l)) return;
    g.usedLetters.push({ l, by: player.id });
    if (g.usedLetters.length >= LETTERS[st.letterSet].length) return endRound(room, null, 'allLetters');
    startTurn(room, nextActive(room, player.id).id);
  },
  addTheme({ room, isHost }, msg) {
    const g = room.game;
    if (!isHost || !['lobby', 'roundResult'].includes(room.phase)) return;
    const text = cleanName(String(msg.text || '').slice(0, 60)).slice(0, 48); // ver D2
    if (!text || g.custom.length >= MAX_CUSTOM) return;
    const id = 'c' + ++g.customSeq;
    g.custom.push({ id, t: text, e: '✨' });
    g.deck.splice(crypto.randomInt(g.deck.length + 1), 0, id);
    broadcast(room);
  },
  removeTheme({ room, isHost }, msg) {
    const g = room.game;
    if (!isHost || room.phase !== 'lobby') return;
    g.custom = g.custom.filter((c) => c.id !== msg.id);
    g.deck = g.deck.filter((i) => i !== msg.id);
    g.used = g.used.filter((i) => i !== msg.id);
    broadcast(room);
  },
  next({ room, isHost }) {
    if (!isHost || room.phase !== 'roundResult') return;
    advance(room);
  },
  reshuffle({ room, isHost }) {
    const g = room.game;
    if (!isHost || !['lobby', 'roundResult'].includes(room.phase)) return;
    rebuildDeck(room, true);
    if (room.phase !== 'lobby' && g.theme) {
      g.used = [g.theme];
      g.deck = g.deck.filter((i) => i !== g.theme);
    }
    g.notice = 'Baralho embaralhado!';
    broadcast(room);
  },
};

module.exports = {
  id: 'tapple',
  minPlayers: 2,
  defaultSettings,
  createState,
  newPlayerState,
  onRoomCreated,
  applySettings,
  publicState,
  startError,
  start,
  reset,
  actions,
};
