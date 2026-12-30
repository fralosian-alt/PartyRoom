'use strict';
// Fluxos comuns a qualquer jogo: entrada, saída, sala de espera, início e volta ao lobby.
const { MAX_ROOMS, rooms, newRoom, removePlayer } = require('./rooms');
const { getPlayer, ensureHost, addPlayer, attach } = require('./players');
const { send, broadcast } = require('./broadcast');
const { clearTimer } = require('./timers');
const { shuffle, cleanName } = require('./util');
const { games, defaultGame } = require('../games/registry');

function sendJoined(ws, room, player) {
  send(ws, { type: 'joined', code: room.code, playerId: player.id, token: player.token });
}

/* ---------- sem sessão ---------- */
function create(ws, msg) {
  if (rooms.size >= MAX_ROOMS) return send(ws, { type: 'error', msg: 'Servidor cheio, tente em instantes.' });
  const name = cleanName(msg.name);
  if (!name) return send(ws, { type: 'error', msg: 'Digite seu nome.' });
  const room = newRoom(defaultGame);
  room.rules.onRoomCreated(room);
  const p = addPlayer(room, name);
  room.hostId = p.id;
  rooms.set(room.code, room);
  attach(ws, room, p);
  sendJoined(ws, room, p);
  broadcast(room);
}

function join(ws, msg) {
  const code = String(msg.code || '').trim().toUpperCase();
  const room = rooms.get(code);
  if (!room) return send(ws, { type: 'error', code: 'no_room', msg: 'Sala não encontrada. Confira o link.' });
  const name = cleanName(msg.name);
  if (!name) return send(ws, { type: 'error', msg: 'Digite seu nome.' });
  const same = room.players.find((p) => p.name.toLowerCase() === name.toLowerCase());
  if (same) {
    if (same.connected) return send(ws, { type: 'error', msg: 'Esse nome já está em uso na sala.' });
    if (room.phase !== 'lobby' && room.rules.protectSeats) {
      return send(ws, { type: 'error', msg: 'Partida em andamento: volte pelo mesmo navegador em que você entrou.' });
    }
    attach(ws, room, same); // retomada pelo nome (ex.: limpou o navegador)
    ensureHost(room);
    room.rules.onPresence?.(room);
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

function rejoin(ws, msg) {
  const code = String(msg.code || '').trim().toUpperCase();
  const room = rooms.get(code);
  if (!room) return send(ws, { type: 'error', code: 'no_room', msg: 'Essa sala não existe mais.' });
  const p = room.players.find((x) => x.token === msg.token);
  if (!p) return send(ws, { type: 'error', code: 'bad_token', msg: 'Entre novamente com seu nome.' });
  attach(ws, room, p);
  ensureHost(room);
  sendJoined(ws, room, p);
  room.rules.onPresence?.(room);
  broadcast(room);
}

/* ---------- com sessão: recebem { ws, room, player, isHost } ---------- */
function settings({ room, isHost }, msg) {
  if (!isHost || room.phase !== 'lobby') return;
  const s = msg.settings || {};
  if (Number.isInteger(s.maxPlayers) && s.maxPlayers >= 2 && s.maxPlayers <= 12) {
    room.settings.maxPlayers = Math.max(s.maxPlayers, room.players.length);
  }
  room.rules.applySettings(room, s);
  broadcast(room);
}

/** Troca o jogo da sala, mantendo participantes e o máximo da sala. As opções do jogo recomeçam. */
function selectGame({ room, isHost }, msg) {
  if (!isHost || room.phase !== 'lobby') return;
  const rules = games.get(msg.gameId);
  if (!rules || rules === room.rules) return;
  room.rules = rules;
  room.settings = { maxPlayers: room.settings.maxPlayers, ...rules.defaultSettings() };
  room.game = rules.createState();
  for (const p of room.players) p.game = rules.newPlayerState();
  rules.onRoomCreated(room);
  broadcast(room);
}

function move({ room, isHost }, msg) {
  if (!isHost || room.phase !== 'lobby') return;
  const i = room.players.findIndex((p) => p.id === msg.id);
  const j = i + (msg.dir < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= room.players.length) return;
  [room.players[i], room.players[j]] = [room.players[j], room.players[i]];
  broadcast(room);
}

function shuffleOrder({ room, isHost }) {
  if (!isHost || room.phase !== 'lobby') return;
  shuffle(room.players);
  broadcast(room);
}

function kick({ room, player, isHost }, msg) {
  if (!isHost || room.phase !== 'lobby' || msg.id === player.id) return;
  const t = getPlayer(room, msg.id);
  if (!t) return;
  if (t.ws) {
    send(t.ws, { type: 'kicked' });
    t.ws.ctx = null;
  }
  removePlayer(room, t.id);
  broadcast(room);
}

function start({ ws, room, isHost }) {
  if (!isHost || room.phase !== 'lobby') return;
  room.players = room.players.filter((p) => p.connected); // ver D3 em test/DEFEITOS.md
  const min = room.rules.minPlayers;
  if (room.players.length < min) return send(ws, { type: 'error', msg: `São necessários pelo menos ${min} jogadores conectados.` });
  const max = room.rules.maxPlayers;
  if (max && room.players.length > max) return send(ws, { type: 'error', msg: `Este jogo aceita no máximo ${max} jogadores.` });
  const problem = room.rules.startError(room);
  if (problem) return send(ws, { type: 'error', msg: problem });
  room.rules.start(room);
}

function rematch({ room, isHost }) {
  if (!isHost || room.phase !== 'final') return;
  clearTimer(room);
  room.players = room.players.filter((p) => p.connected);
  room.phase = 'lobby';
  room.rules.reset(room);
  ensureHost(room);
  broadcast(room);
}

function leave({ ws, room, player }) {
  ws.ctx = null;
  if (room.phase === 'lobby') {
    removePlayer(room, player.id);
    if (rooms.has(room.code)) broadcast(room);
  } else {
    player.connected = false;
    player.ws = null;
    player.lastSeen = Date.now();
    ensureHost(room);
    room.rules.onPresence?.(room);
    broadcast(room);
  }
}

function disconnect(ws) {
  const ctx = ws.ctx;
  if (!ctx) return;
  const { room, player } = ctx;
  if (player.ws !== ws) return;
  player.connected = false;
  player.ws = null;
  player.lastSeen = Date.now();
  room.lastActive = Date.now();
  ensureHost(room);
  room.rules.onPresence?.(room);
  broadcast(room);
}

module.exports = { create, join, rejoin, settings, selectGame, move, shuffleOrder, kick, start, rematch, leave, disconnect };
