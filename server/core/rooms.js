'use strict';
// Salas em memória: criação, remoção de participantes, encerramento e limpeza.
const crypto = require('crypto');
const { clearTimer } = require('./timers');
const { getPlayer, ensureHost } = require('./players');
const { broadcast } = require('./broadcast');

const MAX_ROOMS = 1000;
const rooms = new Map();

function genCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  for (;;) {
    let c = '';
    for (let i = 0; i < 5; i++) c += A[crypto.randomInt(A.length)];
    if (!rooms.has(c)) return c;
  }
}

/** Monta uma sala para o jogo dado. Ainda não a registra em `rooms`. */
function newRoom(rules) {
  return {
    code: genCode(),
    hostId: null,
    players: [],
    settings: { maxPlayers: 8, ...rules.defaultSettings() },
    phase: 'lobby', // 'lobby' e 'final' são do núcleo; as demais fases são do jogo
    timer: null,
    lastActive: Date.now(),
    rules, // módulo do jogo
    game: rules.createState(), // estado do jogo nesta sala
  };
}

function deleteRoom(room) {
  clearTimer(room);
  rooms.delete(room.code);
}

function removePlayer(room, id) {
  room.players = room.players.filter((p) => p.id !== id);
  if (!room.players.length) return deleteRoom(room);
  ensureHost(room);
  if (!getPlayer(room, room.hostId)) room.hostId = room.players[0].id;
}

/** Remove quem sumiu da sala de espera e apaga salas abandonadas. */
function sweep(now = Date.now()) {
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
      deleteRoom(room);
    }
  }
}

const startCleanup = () => setInterval(() => sweep(), 5000);

module.exports = { MAX_ROOMS, rooms, newRoom, deleteRoom, removePlayer, sweep, startCleanup };
