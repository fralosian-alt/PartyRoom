'use strict';
/*
 * Persona: dedução. Cada um vê as identidades dos outros, nunca a própria.
 * Fases: check (conferência e "Pronto") → turn → roundResult → check … → final.
 * Passos do turno: idle → guess (10 s) → vote (10 s). Qualquer resposta passa a vez.
 * O servidor envia um estado diferente para cada participante (perPlayer).
 */
const { IDENTITIES } = require('./identities');
const { shuffle } = require('../../core/util');
const { setNamedTimer, clearNamedTimer, clearTimer } = require('../../core/timers');
const { getPlayer } = require('../../core/players');
const { broadcast } = require('../../core/broadcast');

const STEP_MS = 10000;
const MINUTES_PER_PLAYER = 5; // tempo da rodada = (jogadores − 1) × 5 min
const BASE = 100;
const MAX_BONUS = 50;
const HINT_COST = 25;
const WRONG_COST = 10;
const SWAP_KINDS = ['identity', 'category'];
const CATEGORIES = [...new Set(IDENTITIES.map((i) => i.category))];
const ANSWERS = ['sim', 'nao', 'talvez'];

const createState = () => ({
  round: 0, identities: new Map(), used: new Set(), roundMs: 0, roundEndsAt: 0, timeUp: false,
  turnId: null, lastTurnId: null, step: 'idle', stepEndsAt: 0, bonus: 0, votes: new Map(),
  lastAnswer: null, lastGuess: null, ranking: [], winnerIds: [],
});

const newPlayerState = () => ({
  score: 0, roundScore: 0, status: 'playing', ready: false, helper: null, helpDone: false, errors: 0,
  incoming: new Map(), blocked: new Set(), // incoming: quem pediu → tipo de troca
});

const connected = (room) => room.players.filter((p) => p.connected);
const canPlay = (p) => p.connected && p.game.status === 'playing';

/**
 * Sorteia só dentro das categorias escolhidas. Prefere identidades ainda não usadas na rodada;
 * se acabarem (muitas trocas), reaproveita as que ninguém está segurando.
 */
function draw(g, categories, current) {
  const held = new Set([...g.identities.values()].map((i) => i.name));
  const pool = IDENTITIES.filter((i) => categories.includes(i.category) && !held.has(i.name) && i.name !== current);
  const fresh = pool.filter((i) => !g.used.has(i.name));
  const pick = shuffle([...(fresh.length ? fresh : pool)])[0];
  g.used.add(pick.name);
  return pick;
}

function startRound(room) {
  const g = room.game;
  clearTimer(room);
  g.round += 1;
  g.used = new Set();
  g.identities = new Map();
  for (const p of room.players) {
    p.game = { ...newPlayerState(), score: p.game.score };
    g.identities.set(p.id, draw(g, room.settings.categories));
  }
  Object.assign(g, {
    roundEndsAt: 0, timeUp: false, turnId: null, lastTurnId: null, step: 'idle', stepEndsAt: 0,
    votes: new Map(), lastAnswer: null, lastGuess: null,
  });
  room.phase = 'check';
  broadcast(room);
}

function checkReady(room) {
  if (room.phase !== 'check') return false;
  const on = connected(room);
  if (on.length < 2 || !on.every((p) => p.game.ready)) return false;
  const g = room.game;
  room.phase = 'turn';
  for (const p of room.players) p.game.incoming.clear();
  g.roundEndsAt = Date.now() + g.roundMs;
  setNamedTimer(room, 'round', g.roundMs, () => {
    if (room.phase !== 'turn') return;
    g.timeUp = true; // quem está no meio de uma ação conclui
    if (g.step === 'idle') endRound(room);
    else broadcast(room);
  });
  const start = (g.round - 1) % room.players.length; // quem começa gira a cada rodada
  g.lastTurnId = room.players[(start + room.players.length - 1) % room.players.length].id;
  passTurn(room);
  return true;
}

/** Volta ao passo parado e entrega a vez ao próximo que ainda está tentando. */
function passTurn(room) {
  const g = room.game;
  clearNamedTimer(room, 'step');
  g.step = 'idle';
  g.stepEndsAt = 0;
  if (g.turnId) g.lastTurnId = g.turnId;
  g.turnId = null;
  if (g.timeUp || !room.players.some((p) => p.game.status === 'playing')) return endRound(room);
  const n = room.players.length;
  const from = room.players.findIndex((p) => p.id === g.lastTurnId);
  for (let k = 1; k <= n; k++) {
    const p = room.players[(from + k) % n];
    if (canPlay(p)) {
      g.turnId = p.id;
      break;
    }
  }
  broadcast(room); // turnId null: aguardando alguém reconectar (o relógio segue)
}

function setStep(room, step, onTimeout) {
  const g = room.game;
  g.step = step;
  g.stepEndsAt = Date.now() + STEP_MS;
  setNamedTimer(room, 'step', STEP_MS, onTimeout);
  broadcast(room);
}

/** Termina o passo atual mantendo a vez (ou encerra a rodada se o relógio já zerou). */
function backToIdle(room) {
  const g = room.game;
  clearNamedTimer(room, 'step');
  g.step = 'idle';
  g.stepEndsAt = 0;
  if (g.timeUp) return endRound(room);
  broadcast(room);
}

function startVote(room) {
  if (room.phase !== 'turn' || room.game.step !== 'guess') return;
  room.game.votes = new Map();
  setStep(room, 'vote', () => resolveVote(room));
}

const voters = (room) => connected(room).filter((p) => p.id !== room.game.turnId);

function resolveVote(room) {
  const g = room.game;
  if (room.phase !== 'turn' || g.step !== 'vote') return;
  const eligible = voters(room);
  const p = getPlayer(room, g.turnId);
  if (!eligible.length) { // ninguém para validar: cancela sem pontos nem penalidade
    g.lastGuess = { by: p.id, ok: null };
    return p.connected ? backToIdle(room) : passTurn(room);
  }
  const yes = eligible.filter((v) => g.votes.get(v.id) === true).length;
  const ok = yes * 2 > eligible.length; // maioria simples estrita; quem não votou não confirma
  if (ok) {
    p.game.status = 'solved';
    p.game.roundScore = Math.max(0, BASE + g.bonus - (p.game.helper ? HINT_COST : 0) - p.game.errors * WRONG_COST);
  } else {
    p.game.errors += 1;
  }
  g.lastGuess = { by: p.id, ok };
  passTurn(room);
}

function endRound(room) {
  if (room.phase !== 'turn') return;
  const g = room.game;
  clearTimer(room);
  room.phase = 'roundResult';
  g.turnId = null;
  g.step = 'idle';
  g.stepEndsAt = 0;
  for (const p of room.players) p.game.score += p.game.roundScore;
  broadcast(room);
}

function finish(room) {
  const g = room.game;
  clearTimer(room);
  room.phase = 'final';
  const list = room.players
    .map((p) => ({ id: p.id, name: p.name, color: p.color, score: p.game.score }))
    .sort((a, b) => b.score - a.score);
  list.forEach((x, i) => (x.place = i && x.score === list[i - 1].score ? list[i - 1].place : i + 1));
  g.ranking = list;
  g.winnerIds = list.filter((x) => x.place === 1).map((x) => x.id);
  broadcast(room);
}

/** Alguém entrou, voltou ou caiu. */
function onPresence(room) {
  const g = room.game;
  if (room.phase === 'check') return checkReady(room);
  if (room.phase !== 'turn') return;
  const active = g.turnId && getPlayer(room, g.turnId);
  if (!active) {
    if (room.players.some(canPlay)) passTurn(room);
    return;
  }
  if (!active.connected && g.step !== 'vote') return passTurn(room); // palpite interrompido: sem penalidade
  if (g.step === 'vote' && voters(room).every((v) => g.votes.has(v.id))) resolveVote(room);
}

/* ---------------------------------------------------------------- estado por participante */
function publicState(room, corePlayer, viewerId) {
  const g = room.game;
  const reveal = room.phase === 'roundResult' || room.phase === 'final';
  const inGame = room.phase !== 'lobby';
  const me = getPlayer(room, viewerId);
  return {
    players: room.players.map((p) => {
      const identity = inGame && (reveal || p.id !== viewerId) ? g.identities.get(p.id) : null;
      return {
        ...corePlayer(p),
        score: p.game.score,
        roundScore: reveal ? p.game.roundScore : 0,
        status: p.game.status,
        ready: p.game.ready,
        usedHint: !!p.game.helper,
        identity: identity ? { name: identity.name, category: identity.category } : null,
      };
    }),
    you: me ? {
      helper: me.game.helper,
      helpDone: me.game.helpDone,
      helpFrom: room.players.filter((p) => p.game.helper === me.id && !p.game.helpDone).map((p) => p.id),
      incoming: [...me.game.incoming].map(([from, kind]) => ({ from, kind })),
      asked: room.players.filter((p) => p.game.incoming.has(me.id)).map((p) => p.id),
      refused: room.players.filter((p) => p.game.blocked.has(me.id)).map((p) => p.id),
      voted: g.votes.has(me.id),
    } : null,
    categories: CATEGORIES,
    round: g.round,
    totalRounds: room.settings.rounds,
    turnPlayerId: g.turnId,
    step: g.step,
    stepEndsAt: g.stepEndsAt,
    roundEndsAt: g.roundEndsAt,
    roundMs: g.roundMs,
    timeUp: g.timeUp,
    lastAnswer: g.lastAnswer,
    lastGuess: g.lastGuess,
    ranking: g.ranking,
    winnerIds: g.winnerIds,
  };
}

/* ---------------------------------------------------------------- ações */
const myTurn = (room, player, steps) =>
  room.phase === 'turn' && room.game.turnId === player.id && steps.includes(room.game.step);

const actions = {
  swapRequest({ room, player }, msg) {
    const t = getPlayer(room, msg.target);
    const kind = msg.kind ?? 'identity';
    if (room.phase !== 'check' || !t || t === player || !t.connected || !SWAP_KINDS.includes(kind)) return;
    if (kind === 'category' && room.settings.categories.length < 2) return;
    if (t.game.blocked.has(player.id) || t.game.incoming.has(player.id)) return;
    t.game.incoming.set(player.id, kind);
    broadcast(room);
  },
  swapAnswer({ room, player }, msg) {
    if (room.phase !== 'check' || !player.game.incoming.has(msg.from)) return;
    if (msg.change === true) {
      const g = room.game;
      const old = g.identities.get(player.id);
      const chosen = room.settings.categories;
      const other = player.game.incoming.get(msg.from) === 'category';
      g.identities.set(player.id, draw(g, other ? chosen.filter((c) => c !== old.category) : chosen, old.name));
      player.game.incoming.clear(); // os demais pedidos eram sobre a identidade antiga
    } else {
      player.game.incoming.delete(msg.from);
      player.game.blocked.add(msg.from); // vale só para este par, nesta rodada
    }
    broadcast(room);
  },
  ready({ room, player }, msg) {
    if (room.phase !== 'check') return;
    player.game.ready = msg.value !== false;
    if (!checkReady(room)) broadcast(room);
  },
  answer({ room, player }, msg) {
    if (!myTurn(room, player, ['idle']) || !ANSWERS.includes(msg.value)) return;
    room.game.lastAnswer = { by: player.id, value: msg.value };
    passTurn(room);
  },
  hint({ room, player }, msg) { // pede ajuda a outro participante
    if (!myTurn(room, player, ['idle'])) return;
    const t = getPlayer(room, msg.target);
    if (!t || t === player || !t.connected) return;
    const current = player.game.helper && getPlayer(room, player.game.helper);
    // uma por rodada; só dá para escolher outra pessoa se a primeira caiu antes de ajudar
    if (player.game.helper && (player.game.helpDone || current?.connected)) return;
    player.game.helper = t.id;
    broadcast(room);
  },
  helpDone({ room, player }, msg) {
    const asker = getPlayer(room, msg.from);
    if (room.phase !== 'turn' || !asker || asker.game.helper !== player.id || asker.game.helpDone) return;
    asker.game.helpDone = true;
    broadcast(room);
  },
  guess({ room, player }) {
    const g = room.game;
    if (!myTurn(room, player, ['idle']) || g.timeUp) return;
    g.bonus = Math.round((MAX_BONUS * Math.max(0, g.roundEndsAt - Date.now())) / g.roundMs);
    g.lastGuess = null;
    setStep(room, 'guess', () => startVote(room));
  },
  vote({ room, player }, msg) {
    const g = room.game;
    if (room.phase !== 'turn' || g.step !== 'vote' || player.id === g.turnId) return;
    if (g.votes.has(player.id) || typeof msg.approve !== 'boolean') return;
    g.votes.set(player.id, msg.approve);
    if (voters(room).every((v) => g.votes.has(v.id))) resolveVote(room);
    else broadcast(room);
  },
  giveUp({ room, player }) {
    if (!myTurn(room, player, ['idle'])) return;
    player.game.status = 'gaveup';
    passTurn(room);
  },
  nextRound({ room, isHost }) {
    if (!isHost || room.phase !== 'roundResult') return;
    if (room.game.round < room.settings.rounds) startRound(room);
    else finish(room);
  },
};

module.exports = {
  id: 'persona',
  minPlayers: 2,
  maxPlayers: 8,
  perPlayer: true, // cada um recebe um estado diferente
  protectSeats: true, // durante a partida, não se assume vaga só pelo apelido
  defaultSettings: () => ({ rounds: 3, categories: [...CATEGORIES] }),
  createState,
  newPlayerState,
  onRoomCreated: () => {},
  applySettings: (room, s) => {
    if ([1, 3, 5].includes(s.rounds)) room.settings.rounds = s.rounds;
    if (Array.isArray(s.categories)) room.settings.categories = CATEGORIES.filter((c) => s.categories.includes(c));
  },
  publicState,
  startError: (room) => (room.settings.categories.length ? null : 'Selecione pelo menos uma categoria.'),
  start(room) {
    const g = room.game;
    for (const p of room.players) p.game = newPlayerState();
    g.round = 0;
    g.ranking = [];
    g.winnerIds = [];
    g.roundMs = (room.players.length - 1) * MINUTES_PER_PLAYER * 60000;
    startRound(room);
  },
  reset(room) {
    room.game = createState();
    for (const p of room.players) p.game = newPlayerState();
  },
  onPresence,
  actions,
};
